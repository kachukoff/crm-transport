from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.database import get_db
from app.models.vehicle import Vehicle
from app.models.order import Order
from app.schemas.vehicle import VehicleCreate, VehicleListResponse, VehicleResponse
from pydantic import BaseModel
from typing import Optional
from app.dependencies import require_staff

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.post(
    "/", response_model=VehicleResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff)]
)

async def create_vehicle(vehicle: VehicleCreate, db: AsyncSession = Depends(get_db)):
    db_vehicle = Vehicle(**vehicle.model_dump())
    db.add(db_vehicle)
    await db.commit()
    await db.refresh(db_vehicle)
    return db_vehicle


@router.get(
    "/", 
    response_model=VehicleListResponse,
    dependencies=[Depends(require_staff)]
)

async def get_vehicles(
    search: str | None = Query(None, max_length=100),
    vehicle_type: str | None = Query(None, alias="type"),
    vehicle_status: str | None = Query(None, alias="status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    sort_by: str = Query("id"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
):
    query = select(Vehicle)

    if vehicle_type:
        query = query.where(Vehicle.vehicle_type == vehicle_type)

    if vehicle_status:
        query = query.where(Vehicle.status == vehicle_status)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Vehicle.plate_number.ilike(pattern),
                Vehicle.brand.ilike(pattern),
                Vehicle.model.ilike(pattern),
            )
        )

    count_query = select(func.count()).select_from(query.order_by(None).subquery())
    total = (await db.execute(count_query)).scalar_one()

    sort_columns = {
        "id": Vehicle.id,
        "plate": Vehicle.plate_number,
        "brand": Vehicle.brand,
        "type": Vehicle.vehicle_type,
        "capacity": Vehicle.capacity_kg,
        "status": Vehicle.status,
    }
    sort_column = sort_columns.get(sort_by, Vehicle.id)
    order_clause = (
        sort_column.asc().nulls_last()
        if sort_order == "asc"
        else sort_column.desc().nulls_last()
    )

    result = await db.execute(
        query.order_by(order_clause).offset(offset).limit(limit)
    )

    return VehicleListResponse(
        items=result.scalars().all(),
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{vehicle_id}", 
    response_model=VehicleResponse,
    dependencies=[Depends(require_staff)]
)

async def get_vehicle(vehicle_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    db_vehicle = result.scalar_one_or_none()
    if db_vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return db_vehicle

class VehicleUpdate(BaseModel):
    plate_number: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    vehicle_type: Optional[str] = None
    capacity_kg: Optional[int] = None
    status: Optional[str] = None


@router.patch(
        "/{vehicle_id}", 
        response_model=VehicleResponse,
        dependencies=[Depends(require_staff)]
)

async def update_vehicle(vehicle_id: int, data: VehicleUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    db_vehicle = result.scalar_one_or_none()
    if db_vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(db_vehicle, key, value)

    await db.commit()
    await db.refresh(db_vehicle)
    return db_vehicle


@router.delete(
    "/{vehicle_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_staff)]
)

async def delete_vehicle(vehicle_id: int, db: AsyncSession = Depends(get_db)):
    # 1. Проверяем, есть ли у машины заказы
    result = await db.execute(select(func.count(Order.id)).where(Order.vehicle_id == vehicle_id))
    orders_count = result.scalar()

    if orders_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Нельзя удалить машину, у неё есть {orders_count} заказ(ов)"
        )

    # 2. Ищем машину
    result = await db.execute(select(Vehicle).where(Vehicle.id == vehicle_id))
    db_vehicle = result.scalar_one_or_none()
    if db_vehicle is None:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    # 3. Удаляем
    await db.delete(db_vehicle)
    await db.commit()
    return None