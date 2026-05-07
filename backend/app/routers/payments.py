import stripe
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.deps import get_current_user
from app.models import User, UserLog
from app.schemas import CheckoutSessionOut

router = APIRouter(prefix="/api/stripe", tags=["payments"])

stripe.api_key = settings.STRIPE_SECRET_KEY


@router.post("/create-checkout-session", response_model=CheckoutSessionOut)
async def create_checkout_session(user: User = Depends(get_current_user)):
    if user.is_premium:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El usuario ya es Premium")

    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            payment_method_types=["card"],
            line_items=[{"price": settings.STRIPE_PRICE_ID, "quantity": 1}],
            client_reference_id=str(user.id),
            customer_email=user.email,
            success_url=f"{settings.FRONTEND_URL}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{settings.FRONTEND_URL}/payment/cancel",
        )
    except stripe.StripeError as e:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            f"Error de Stripe: {getattr(e, 'user_message', None) or str(e)}",
        )

    return CheckoutSessionOut(checkout_url=session.url)


@router.post("/webhook")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    payload = await request.body()
    signature = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload=payload,
            sig_header=signature,
            secret=settings.STRIPE_WEBHOOK_SECRET,
        )
    except (ValueError, stripe.SignatureVerificationError) as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Webhook inválido: {e}")

    if event["type"] == "checkout.session.completed":
        session_obj = event["data"]["object"]
        user_id_str = session_obj.get("client_reference_id")
        if not user_id_str:
            return {"received": True, "warning": "Sin client_reference_id"}

        user = await db.scalar(select(User).where(User.id == int(user_id_str)))
        if user and not user.is_premium:
            user.is_premium = True
            db.add(
                UserLog(
                    user_id=user.id,
                    action="upgrade_premium",
                    message=f"Pago confirmado vía Stripe (session={session_obj['id']})",
                )
            )
            await db.commit()

    return {"received": True}
