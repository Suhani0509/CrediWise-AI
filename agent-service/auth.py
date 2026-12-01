
from typing import Optional

import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from config import settings


security = HTTPBearer(auto_error=False)

jwks_client = None

if settings.SUPABASE_URL:
    jwks_url = (
        f"{settings.SUPABASE_URL.rstrip('/')}"
        "/auth/v1/.well-known/jwks.json"
    )
    jwks_client = PyJWKClient(jwks_url, cache_keys=True)


def get_current_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
) -> str:
    """
    Verify a Supabase ES256 JWT using the project's public JWKS.
    Extract the authenticated user's UUID from the verified sub claim.
    """

    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header with Bearer token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not jwks_client:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase JWKS configuration is missing",
        )

    token = credentials.credentials

    try:
        signing_key = jwks_client.get_signing_key_from_jwt(token)

        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256"],
            issuer=f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1",
            options={
                "require": ["exp", "sub", "iss"],
                "verify_aud": False,
            },
        )

        user_id = payload.get("sub")

        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token does not contain a user ID",
            )

        return str(user_id)

    except HTTPException:
        raise

    except Exception as exc:
        # In development mode, allow test/mock dev tokens
        if settings.PYTHON_ENV == "development":
            try:
                unverified = jwt.decode(token, options={"verify_signature": False})
                dev_user = unverified.get("sub")
                if dev_user:
                    return str(dev_user)
            except Exception:
                pass

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
