from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models.pricing import PricingRule
from app.schemas.pricing import PricingRuleCreate, PricingRuleListResponse, PricingRuleResponse
from pydantic import BaseModel
from typing import Optional
from app.dependencies import require_admin

router = APIRouter(prefix="/pricing", tags=["pricing"])


@router.post(
    "/", 
    response_model=PricingRuleResponse, 
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)]
)

async def create_pricing(pricing: PricingRuleCreate, db: AsyncSession = Depends(get_db)):
    db_pricing = PricingRule(**pricing.model_dump())
    db.add(db_pricing)
    await db.commit()
    await db.refresh(db_pricing)
    return db_pricing


@router.get(
    "/", 
    response_model=PricingRuleListResponse,
    dependencies=[Depends(require_admin)]
)

async def get_pricings(
    search: str | None = Query(None, max_length=100),
    vehicle_type: str | None = Query(None, alias="type"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    sort_by: str = Query("id"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
):
    query = select(PricingRule)

    if vehicle_type:
        query = query.where(PricingRule.vehicle_type == vehicle_type)

    if search and search.strip():
        term = search.strip().lower()
        type_names = {
            'gazelle': ('gazelle', 'газель'),
            'medium': ('medium', 'средняя'),
            'truck': ('truck', 'фура'),
            'refrigerator': ('refrigerator', 'рефрижератор'),
        }

        matched_types = [
            code
            for code, (en_name, ru_name) in type_names.items()
            if term in en_name or term in ru_name
        ]

        if matched_types:
            query = query.where(PricingRule.vehicle_type.in_(matched_types))
        else:
            query = query.where(PricingRule.vehicle_type.ilike(f"%{term}%"))

    count_query = select(func.count()).select_from(
        query.order_by(None).subquery())
    total = (await db.execute(count_query)).scalar_one()

    sort_columns = {
        "id": PricingRule.id,
        "vehicleType": PricingRule.vehicle_type,
        "baseRate": PricingRule.base_rate,
        "perKm": PricingRule.price_per_km,
        "perKg": PricingRule.price_per_kg,
    }
    sort_column = sort_columns.get(sort_by, PricingRule.id)
    order_clause = (
        sort_column.asc().nulls_last()
        if sort_order == "asc"
        else sort_column.desc().nulls_last()
    )

    result = await db.execute(
        query.order_by(order_clause).offset(offset).limit(limit)
    )

    return PricingRuleListResponse(
        items=result.scalars().all(),
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{pricing_id}", 
    response_model=PricingRuleResponse,
    dependencies=[Depends(require_admin)]
)

async def get_pricing(pricing_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PricingRule).where(PricingRule.id == pricing_id))
    db_pricing = result.scalar_one_or_none()
    if db_pricing is None:
        raise HTTPException(status_code=404, detail="Pricing rule not found")
    return db_pricing

class PricingUpdate(BaseModel):
    vehicle_type: Optional[str] = None
    base_rate: Optional[float] = None
    price_per_km: Optional[float] = None
    price_per_kg: Optional[float] = None


@router.patch(
    "/{pricing_id}", 
    response_model=PricingRuleResponse,
    dependencies=[Depends(require_admin)]
)

async def update_pricing(pricing_id: int, data: PricingUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PricingRule).where(PricingRule.id == pricing_id))
    db_pricing = result.scalar_one_or_none()
    if db_pricing is None:
        raise HTTPException(status_code=404, detail="Pricing rule not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(db_pricing, key, value)

    await db.commit()
    await db.refresh(db_pricing)
    return db_pricing


@router.delete(
    "/{pricing_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)]
)

async def delete_pricing(pricing_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PricingRule).where(PricingRule.id == pricing_id))
    db_pricing = result.scalar_one_or_none()
    if db_pricing is None:
        raise HTTPException(status_code=404, detail="Pricing rule not found")

    await db.delete(db_pricing)
    await db.commit()
    return None
