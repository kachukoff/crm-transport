from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.driver import Driver
from app.models.order import Order
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.order import OrderResponse
from app.dependencies import require_staff

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

COMPLETED_STATUSES = {"delivered", "completed"}


@router.get(
    "/summary",
    dependencies=[Depends(require_staff)]
)

async def get_dashboard_summary(db: AsyncSession = Depends(get_db)):
    active_orders = await db.execute(
        select(func.count(Order.id)).where(
            Order.status.in_(["new", "assigned", "in_progress"])
        )
    )

    new_orders = await db.execute(
        select(func.count(Order.id)).where(Order.status == "new")
    )

    available_vehicles = await db.execute(
        select(func.count(Vehicle.id)).where(Vehicle.status == "available")
    )

    active_drivers = await db.execute(
        select(func.count(Driver.id)).where(
            Driver.status.in_(["available", "on_route"])
        )
    )

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = today_start.replace(day=1)
    week_start = today_start - timedelta(days=6)

    month_result = await db.execute(
        select(Order.status, Order.price, Order.created_at)
        .where(Order.created_at >= month_start)
    )
    month_orders = month_result.all()

    week_result = await db.execute(
        select(Order.status, Order.price, Order.created_at)
        .where(Order.created_at >= week_start)
    )
    week_orders = week_result.all()

    status_result = await db.execute(
        select(Order.status, func.count(Order.id))
        .group_by(Order.status)
    )
    status_counts = {
        status: count for status, count in status_result.all()
    }

    revenue_month = sum(
        float(price or 0)
        for status, price, _ in month_orders
        if status in COMPLETED_STATUSES
    )
    revenue_today = sum(
        float(price or 0)
        for status, price, created_at in month_orders
        if status in COMPLETED_STATUSES and created_at >= today_start
    )

    weekly = []
    for offset in range(7):
        day = today_start.date() - timedelta(days=6 - offset)
        day_orders = [
            (status, price)
            for status, price, created_at in week_orders
            if created_at and created_at.date() == day
        ]
        weekly.append({
            "date": day.isoformat(),
            "orders": len(day_orders),
            "revenue": sum(
                float(price or 0)
                for status, price in day_orders
                if status in COMPLETED_STATUSES
            ),
        })

    return {
        "active_orders": active_orders.scalar(),
        "new_orders": new_orders.scalar(),
        "available_vehicles": available_vehicles.scalar(),
        "active_drivers": active_drivers.scalar(),
        "revenue_month": revenue_month,
        "revenue_today": revenue_today,
        "completed_month": sum(
            1 for status, _, _ in month_orders
            if status in COMPLETED_STATUSES
        ),
        "cancelled_month": sum(
            1 for status, _, _ in month_orders
            if status == "cancelled"
        ),
        "status_counts": status_counts,
        "weekly": weekly,
    }


@router.get("/driver")
async def get_driver_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "driver":
        raise HTTPException(
            status_code=403,
            detail="Dashboard is available only for drivers",
        )

    driver_result = await db.execute(
        select(Driver).where(Driver.user_id == current_user.id)
    )
    driver = driver_result.scalar_one_or_none()

    if driver is None:
        raise HTTPException(status_code=404, detail="Driver profile not found")

    orders_result = await db.execute(
        select(Order)
        .options(
            selectinload(Order.client),
            selectinload(Order.route),
            selectinload(Order.driver),
            selectinload(Order.vehicle),
        )
        .where(Order.driver_id == driver.id)
        .order_by(Order.created_at.desc())
    )
    orders = orders_result.scalars().all()

    active_statuses = {"new", "assigned", "in_progress"}
    completed_statuses = COMPLETED_STATUSES

    completed_orders = [
        order for order in orders
        if order.status in completed_statuses
    ]
    active_orders = [
        order for order in orders
        if order.status in active_statuses
    ]

    earnings = sum(
        float(order.price or 0) for order in completed_orders
    )

    today = datetime.now(timezone.utc).date()
    start_day = today - timedelta(days=6)

    weekly = []
    for offset in range(7):
        day = start_day + timedelta(days=offset)
        day_orders = [
            order for order in orders
            if order.created_at and order.created_at.date() == day
        ]
        day_earnings = sum(
            float(order.price or 0)
            for order in day_orders
            if order.status in completed_statuses
        )
        weekly.append({
            "date": day.isoformat(),
            "orders": len(day_orders),
            "earnings": day_earnings,
        })

    current_order = next(
        (order for order in active_orders if order.vehicle_id),
        None,
    )

    return {
        "driver": {
            "id": driver.id,
            "full_name": driver.full_name,
            "status": driver.status,
            "vehicle_plate": (
                current_order.vehicle.plate_number
                if current_order and current_order.vehicle
                else None
            ),
        },
        "stats": {
            "active_orders": len(active_orders),
            "completed_orders": len(completed_orders),
            "total_orders": len(orders),
            "earnings": earnings,
            "today_orders": sum(
                1 for order in orders
                if order.created_at and order.created_at.date() == today
            ),
        },
        "weekly": weekly,
        "recent_orders": [
            OrderResponse.model_validate(order) for order in orders[:8]
        ],
    }
