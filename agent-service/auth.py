from typing import Optional
from fastapi import HTTPException, Security, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from config import settings

security = HTTPBearer(auto_error=False)


def get_current_user_id(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> str:
    """
    Validates Supabase JWT and extracts the user's UUID (sub claim).
    Does NOT trust user-supplied ID from request payload.
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header with Bearer token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    # If in local development and secret is not yet pasted, allow unverified decode with warning
    secret = settings.SUPABASE_JWT_SECRET

    if not secret:
        if settings.PYTHON_ENV == "development":
            try:
                # In development without JWT secret, decode payload without verification
                payload = jwt.get_unverified_claims(token)
                user_id = payload.get("sub")
                if not user_id:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid token: missing subject (user ID) claim"
                    )
                return str(user_id)
            except Exception as e:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail=f"Invalid JWT token: {str(e)}"
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="SUPABASE_JWT_SECRET is not configured on the server"
            )

    try:
        # Standard Supabase tokens use HS256 with project JWT secret
        payload = jwt.decode(
            token,
            secret,
            algorithms=["HS256", "RS256"],
            options={"verify_aud": False}
        )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token does not contain user ID (sub claim)"
            )
        return str(user_id)
    except JWTError as err:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"JWT verification failed: {str(err)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
