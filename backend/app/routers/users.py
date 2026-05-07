import random

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user, require_premium
from app.models import User, UserLog
from app.schemas import TaskResult, UserLogOut, UserOut

router = APIRouter(prefix="/api", tags=["users"])


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user


@router.get("/tasks/basic", response_model=TaskResult)
async def basic_task(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    db.add(UserLog(user_id=user.id, action="basic_task", message="Ejecutó tarea básica"))
    await db.commit()
    return TaskResult(
        message="Tarea básica ejecutada correctamente",
        data={"feature": "Acceso al panel general", "tier": "free"},
    )


@router.get("/tasks/premium", response_model=TaskResult)
async def premium_task(
    user: User = Depends(require_premium),
    db: AsyncSession = Depends(get_db),
):
    db.add(UserLog(user_id=user.id, action="premium_task", message="Ejecutó tarea premium"))
    await db.commit()
    return TaskResult(
        message="Tarea premium completada con éxito",
        data={
            "score": random.randint(85, 100),
            "insights": [
                "Análisis avanzado disponible",
                "Reportes ilimitados activados",
                "Soporte prioritario habilitado",
            ],
            "tier": "premium",
        },
    )


@router.get("/logs", response_model=list[UserLogOut])
async def my_logs(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.scalars(
        select(UserLog)
        .where(UserLog.user_id == user.id)
        .order_by(UserLog.created_at.desc())
        .limit(20)
    )
    return list(result)
