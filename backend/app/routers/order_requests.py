from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import require_staff
from app.models.client import Client
from app.models.order import Order
from app.models.pricing import PricingRule
from app.services.geo import estimate_distance_km
from app.models.order_request import OrderRequest
from app.models.user import User
from app.models.route import Route
from app.models.vehicle import Vehicle
from app.schemas.order_request import (
    OrderRequestCreate,
    OrderRequestListResponse,
    OrderRequestConvertResponse,
    OrderRequestResponse,
    OrderRequestStatusUpdate,
    PublicEstimateRequest,
    PublicEstimateResponse,
)

router = APIRouter(prefix="/order-requests", tags=["order-requests"])
public_router = APIRouter(prefix="/public", tags=["public"])


@public_router.post(
    "/requests",
    response_model=OrderRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_public_order_request(
    data: OrderRequestCreate,
    db: AsyncSession = Depends(get_db),
):
    request = OrderRequest(**data.model_dump())
    db.add(request)
    await db.commit()
    await db.refresh(request)
    return request


@public_router.get("/stats")
async def get_public_stats(db: AsyncSession = Depends(get_db)):
    clients_count = (await db.execute(select(func.count(Client.id)))).scalar_one()
    vehicles_count = (await db.execute(select(func.count(Vehicle.id)))).scalar_one()
    orders_count = (await db.execute(select(func.count(Order.id)))).scalar_one()

    routes_result = await db.execute(
        select(Route).order_by(Route.id.desc()).limit(6)
    )
    routes = routes_result.scalars().all()

    return {
        "clients": clients_count,
        "vehicles": vehicles_count,
        "orders": orders_count,
        "routes": [
            {
                "id": route.id,
                "from_address": route.from_address,
                "to_address": route.to_address,
                "distance_km": route.distance_km,
            }
            for route in routes
        ],
    }


@public_router.post("/estimate", response_model=PublicEstimateResponse)
async def public_estimate_delivery(
    data: PublicEstimateRequest,
    db: AsyncSession = Depends(get_db),
):
    route_result = await db.execute(
        select(Route)
        .where(
            Route.from_address.ilike(data.from_address.strip()),
            Route.to_address.ilike(data.to_address.strip()),
        )
        .limit(1)
    )
    route = route_result.scalar_one_or_none()

    if route is not None and route.distance_km is not None:
        distance = float(route.distance_km)
        from_name = route.from_address
        to_name = route.to_address
    else:
        distance = estimate_distance_km(data.from_address, data.to_address)
        from_name = data.from_address.strip()
        to_name = data.to_address.strip()

        if distance is None:
            raise HTTPException(
                status_code=404,
                detail="Не удалось определить расстояние между городами",
            )

    pricing_result = await db.execute(
        select(PricingRule)
        .where(PricingRule.vehicle_type == data.vehicle_type)
        .limit(1)
    )
    pricing = pricing_result.scalar_one_or_none()

    if pricing is None:
        raise HTTPException(status_code=404, detail="Тариф не найден")

    weight = float(data.weight_kg)
    price = (
        float(pricing.base_rate)
        + distance * float(pricing.price_per_km)
        + weight * float(pricing.price_per_kg)
    )

    return PublicEstimateResponse(
        from_address=from_name,
        to_address=to_name,
        distance_km=distance,
        weight_kg=data.weight_kg,
        vehicle_type=data.vehicle_type,
        estimated_price=round(price, 2),
    )


@router.get("/", response_model=OrderRequestListResponse)
async def get_order_requests(
    request_status: str | None = Query(None, alias="status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_staff),
):
    query = select(OrderRequest)

    if request_status:
        query = query.where(OrderRequest.status == request_status)

    count_query = select(func.count()).select_from(query.order_by(None).subquery())
    total = (await db.execute(count_query)).scalar_one()

    result = await db.execute(
        query
        .order_by(OrderRequest.created_at.desc())
        .offset(offset)
        .limit(limit)
    )

    return OrderRequestListResponse(
        items=result.scalars().all(),
        total=total,
        limit=limit,
        offset=offset,
    )


@router.post(
    "/{request_id}/convert",
    response_model=OrderRequestConvertResponse,
)
async def convert_order_request(
    request_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    result = await db.execute(
        select(OrderRequest).where(OrderRequest.id == request_id)
    )
    request = result.scalar_one_or_none()

    if request is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    if request.status != "new" or request.order_id is not None:
        raise HTTPException(status_code=400, detail="Заявка уже обработана")

    client_result = await db.execute(
        select(Client).where(Client.phone == request.phone)
    )
    client = client_result.scalar_one_or_none()

    if client is None:
        client = Client(
            name=request.name,
            phone=request.phone,
            email=request.email,
            type="legal",
        )
        db.add(client)
        await db.flush()

    route_result = await db.execute(
        select(Route).where(
            func.lower(Route.from_address) == request.from_address.strip().lower(),
            func.lower(Route.to_address) == request.to_address.strip().lower(),
        )
    )
    route = route_result.scalar_one_or_none()

    if route is None:
        route = Route(
            from_address=request.from_address.strip(),
            to_address=request.to_address.strip(),
            distance_km=estimate_distance_km(
                request.from_address,
                request.to_address,
            ),
        )
        db.add(route)
        await db.flush()

    order = Order(
        client_id=client.id,
        route_id=route.id,
        cargo_name=request.cargo_name,
        weight_kg=request.weight_kg,
        source="public_request",
        status="new",
        created_by=current_user.id,
    )
    db.add(order)
    await db.flush()

    request.status = "processed"
    request.processed_at = datetime.now(timezone.utc).replace(tzinfo=None)
    request.order_id = order.id

    await db.commit()

    return OrderRequestConvertResponse(
        request_id=request.id,
        order_id=order.id,
    )


@router.patch(
    "/{request_id}/status",
    response_model=OrderRequestResponse,
)
async def update_order_request_status(
    request_id: int,
    data: OrderRequestStatusUpdate,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_staff),
):
    result = await db.execute(
        select(OrderRequest).where(OrderRequest.id == request_id)
    )
    request = result.scalar_one_or_none()

    if request is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    request.status = data.status
    if data.status != "new":
        request.processed_at = datetime.now(timezone.utc).replace(tzinfo=None)

    await db.commit()
    await db.refresh(request)
    return request
