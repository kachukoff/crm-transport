from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.database import get_db
from app.models.client import Client
from app.models.order import Order
from app.schemas.client import ClientCreate, ClientListResponse, ClientResponse
from pydantic import BaseModel
from typing import Optional
from app.dependencies import require_staff

router = APIRouter(prefix="/clients", tags=["clients"])


@router.post(
    "/", 
    response_model=ClientResponse, 
    status_code=status.HTTP_201_CREATED,
)

async def create_client(client: ClientCreate, db: AsyncSession = Depends(get_db)):
    db_client = Client(**client.model_dump())
    db.add(db_client)
    await db.commit()
    await db.refresh(db_client)
    return db_client


@router.get(
    "/", 
    response_model=ClientListResponse,
    dependencies=[Depends(require_staff)],
)

async def get_clients(
    search: str | None = Query(None, max_length=100),
    client_type: str | None = Query(None, alias="type"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    sort_by: str = Query("id"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
):
    query = select(Client)

    if client_type:
        query = query.where(Client.type == client_type)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Client.name.ilike(pattern),
                Client.inn.ilike(pattern),
                Client.contact_person.ilike(pattern),
                Client.phone.ilike(pattern),
                Client.email.ilike(pattern),
            )
        )

    count_query = select(func.count()).select_from(query.order_by(None).subquery())
    total = (await db.execute(count_query)).scalar_one()

    sort_columns = {
        "id": Client.id,
        "name": Client.name,
        "type": Client.type,
        "inn": Client.inn,
        "contact": Client.contact_person,
        "phone": Client.phone,
    }
    sort_column = sort_columns.get(sort_by, Client.id)
    order_clause = (
        sort_column.asc().nulls_last()
        if sort_order == "asc"
        else sort_column.desc().nulls_last()
    )

    result = await db.execute(
        query.order_by(order_clause).offset(offset).limit(limit)
    )

    return ClientListResponse(
        items=result.scalars().all(),
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{client_id}", 
    response_model=ClientResponse,
    dependencies=[Depends(require_staff)],
)

async def get_single_client(client_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Client).where(Client.id == client_id))
    db_client = result.scalar_one_or_none()
    if db_client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return db_client


class ClientUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    inn: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


@router.patch(
    "/{client_id}", 
    response_model=ClientResponse,
    dependencies=[Depends(require_staff)]
)

async def update_client(client_id: int, data: ClientUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Client).where(Client.id == client_id))
    db_client = result.scalar_one_or_none()
    if db_client is None:
        raise HTTPException(status_code=404, detail="Client not found")

    # Обновляем только те поля, которые переданы
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(db_client, key, value)

    await db.commit()
    await db.refresh(db_client)
    return db_client


@router.delete(
    "/{client_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_staff)]
)

async def delete_client(client_id: int, db: AsyncSession = Depends(get_db)):
    # 1. Проверяем, есть ли у клиента заказы
    result = await db.execute(select(func.count(Order.id)).where(Order.client_id == client_id))
    orders_count = result.scalar()

    if orders_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Нельзя удалить клиента, у него есть {orders_count} заказ(ов)"
        )

    # 2. Ищем клиента
    result = await db.execute(select(Client).where(Client.id == client_id))
    db_client = result.scalar_one_or_none()
    if db_client is None:
        raise HTTPException(status_code=404, detail="Client not found")

    # 3. Удаляем
    await db.delete(db_client)
    await db.commit()
    return None
