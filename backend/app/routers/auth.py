from fastapi import APIRouter, Depends, HTTPException, Response, Cookie
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from app.database import get_db
from app.models.user import User
from app.schemas.user import UserLogin, PasswordChange, UserRegister, UserResponse
from app.security import hash_password, verify_password
from app.auth import create_session, get_user_id_by_token, delete_session
from app.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=UserResponse)
async def login(
  data: UserLogin,
  response: Response,
  db: AsyncSession = Depends(get_db)
):
  # Ищем пользователя по email
  result = await db.execute(select(User).where(User.email == data.email))
  user = result.scalar_one_or_none()

  if not user or not verify_password(data.password, user.password_hash):
    raise HTTPException(status_code=401, detail="Неверный email или пароль")

  if not user.is_approved:
      raise HTTPException(
          status_code=403,
          detail="Аккаунт ожидает подтверждения администратора",
      )

  if not user.is_active:
      raise HTTPException(status_code=403, detail="Пользователь заблокирован")

  # Создаем сессию в Redis
  token = await create_session(user.id)

  # Устанавливаем cookie с токеном (httpOnly для безопасности)
  response.set_cookie(
     key="session_token",
     value=token,
     httponly=True,
     max_age=60 * 60 * 24, # 24 часа
     samesite="lax"
  )

  return user


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=400, detail="Email уже зарегистрирован")

    user = User(
        email=data.email,
        full_name=data.full_name.strip(),
        role="manager",
        is_active=False,
        is_approved=False,
        password_hash=hash_password(data.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/logout")
async def logout(
  response: Response,
  session_token: Optional[str] = Cookie(None)
):
  if session_token:
      await delete_session(session_token)
  response.delete_cookie("session_token")
  return {"message": "Вы вышли из системы"}


@router.patch("/password")
async def change_password(
  data: PasswordChange,
  current_user: User = Depends(get_current_user),
  db: AsyncSession = Depends(get_db),
):
  if not verify_password(data.current_password, current_user.password_hash):
    raise HTTPException(status_code=400, detail="Неверный текущий пароль")

  if data.new_password == data.current_password:
    raise HTTPException(status_code=400, detail="Новый пароль должен отличаться от текущего")

  if len(data.new_password) < 8:
    raise HTTPException(status_code=400, detail="Пароль должен содержать минимум 8 символов")

  if not any(char.isalpha() for char in data.new_password) or not any(char.isdigit() for char in data.new_password):
    raise HTTPException(status_code=400, detail="Пароль должен содержать буквы и цифры")

  current_user.password_hash = hash_password(data.new_password)
  await db.commit()

  return {"message": "Пароль изменён"}


@router.get("/me", response_model=UserResponse)
async def get_me(
  session_token: Optional[str] = Cookie(None),
  db: AsyncSession = Depends(get_db)
):
  if not session_token:
     raise HTTPException(status_code=401, detail="Не авторизован")

  user_id = await get_user_id_by_token(session_token)
  if not user_id:
     raise HTTPException(status_code=401, detail="Сессия истекла")

  result = await db.execute(select(User).where(User.id == user_id))
  user = result.scalar_one_or_none()
  if not user:
     raise HTTPException(status_code=401, detail="Пользователь не найден")

  return user
