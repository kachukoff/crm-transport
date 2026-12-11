from fastapi import APIRouter, Depends, HTTPException,  Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.database import get_db
from app.models.driver import Driver
from app.models.order import Order
from app.models.vehicle import Vehicle
from app.schemas.driver import DriverCreate, DriverListResponse, DriverResponse
from pydantic import BaseModel
from typing import Optional
from app.dependencies import require_staff

router = APIRouter(prefix="/drivers", tags=["drivers"])


@router.post(
    "/", response_model=DriverResponse, 
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_staff)]
)

async def create_driver(driver: DriverCreate, db: AsyncSession = Depends(get_db)):
    db_driver = Driver(**driver.model_dump())
    db.add(db_driver)
    await db.commit()
    await db.refresh(db_driver)
    return db_driver


@router.get(
    "/", 
    response_model=DriverListResponse,
    dependencies=[Depends(require_staff)],
)

async def get_drivers(
    search: str | None = Query(None, max_length=100),
    driver_status: str | None = Query(None, alias="status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    sort_by: str = Query("id"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
):
    filters = []

    if driver_status:
        filters.append(Driver.status == driver_status)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                Driver.full_name.ilike(pattern),
                Driver.phone.ilike(pattern),
                Driver.license_number.ilike(pattern),
            )
        )

    count_query = select(func.count()).select_from(Driver)
    if filters:
        count_query = count_query.where(*filters)
    total = (await db.execute(count_query)).scalar_one()

    # Машина из активного заказа водителя.
    vehicle_plate_subquery = (
        select(Vehicle.plate_number)
        .join(Order, Order.vehicle_id == Vehicle.id)
        .where(
            Order.driver_id == Driver.id,
            Order.status.in_(['assigned', 'in_progress']),
        )
        .order_by(Order.id.desc())
        .limit(1)
        .correlate(Driver)
        .scalar_subquery()
    )

    query = select(Driver, vehicle_plate_subquery.label("vehicle_plate"))
    if filters:
        query = query.where(*filters)

    sort_columns = {
        "id": Driver.id,
        "name": Driver.full_name,
        "phone": Driver.phone,
        "license": Driver.license_number,
        "status": Driver.status,
        "vehicle": vehicle_plate_subquery,
    }
    sort_column = sort_columns.get(sort_by, Driver.id)
    order_clause = (
        sort_column.asc().nulls_last()
        if sort_order == "asc"
        else sort_column.desc().nulls_last()
    )

    query = query.order_by(order_clause).offset(offset).limit(limit)

    rows = (await db.execute(query)).all()

    drivers_with_vehicles = []
    for driver, vehicle_plate in rows:
        driver_data = DriverResponse.model_validate(driver)
        driver_data.vehicle_plate = (
            None if driver.status in ['day_off', 'fired'] else vehicle_plate
        )
        drivers_with_vehicles.append(driver_data)

    return DriverListResponse(
        items=drivers_with_vehicles,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{driver_id}", 
    response_model=DriverResponse,
    dependencies=[Depends(require_staff)],
)

async def get_driver(driver_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).where(Driver.id == driver_id))
    db_driver = result.scalar_one_or_none()
    if db_driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")
    return db_driver


class DriverUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    license_number: Optional[str] = None
    status: Optional[str] = None


@router.patch(
    "/{driver_id}", 
    response_model=DriverResponse,
    dependencies=[Depends(require_staff)]
)

async def update_driver(driver_id: int, data: DriverUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).where(Driver.id == driver_id))
    db_driver = result.scalar_one_or_none()
    if db_driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(db_driver, key, value)

    await db.commit()
    await db.refresh(db_driver)
    return db_driver


@router.delete(
    "/{driver_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_staff)]
)

async def delete_driver(driver_id: int, db: AsyncSession = Depends(get_db)):
    # 1. Проверяем, есть ли у водителя заказы
    result = await db.execute(select(func.count(Order.id)).where(Order.driver_id == driver_id))
    orders_count = result.scalar()

    if orders_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Нельзя удалить водителя, у него есть {orders_count} заказ(ов)"
        )

    # 2. Ищем водителя
    result = await db.execute(select(Driver).where(Driver.id == driver_id))
    db_driver = result.scalar_one_or_none()
    if db_driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")

    # 3. Удаляем
    await db.delete(db_driver)
    await db.commit()
    return None
