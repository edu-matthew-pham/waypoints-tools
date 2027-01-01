#!/usr/bin/env bash
# Supabase's own software on this computer, empty, for the browser tests that can use it. Never a real project.
# Needs Docker and psql. It takes ports 5433, 9999, 3001 and 5000, and containers named waypoints-*.
#   . tests/supabase-here.sh start      (with the dot, so the tests get the addresses)
#   node --test tests/browser/supabase-photos.test.mjs tests/browser/supabase.test.mjs
#   bash tests/supabase-here.sh stop
# The passwords and the secret are made up here and are only for this throwaway copy.
if [ "$1" = stop ]; then docker rm -f waypoints-db waypoints-auth waypoints-rest waypoints-storage >/dev/null; docker network rm waypoints-sb >/dev/null; exit 0; fi

export PGPASSWORD=postgres SUPABASE_JWT=only-for-tests-on-this-computer-0123456789
export SUPABASE_AUTH=http://localhost:9999 SUPABASE_REST=http://localhost:3001 SUPABASE_STORAGE=http://localhost:5000
export SUPABASE_PSQL='psql -h localhost -p 5433 -U postgres postgres'
# a key for one of Supabase's own roles, signed with the secret above
sb_key() { node -e 'const c=require("crypto"),b=(x)=>Buffer.from(JSON.stringify(x)).toString("base64url"),h=b({alg:"HS256",typ:"JWT"})+"."+b({role:process.argv[1],iss:"supabase",exp:2100000000});console.log(h+"."+c.createHmac("sha256",process.env.SUPABASE_JWT).update(h).digest("base64url"))' "$1"; }
sb_run() { docker run -d --name "waypoints-$1" --network waypoints-sb "${@:2}" >/dev/null; }

docker network create waypoints-sb >/dev/null
sb_run db -p 5433:5432 -e POSTGRES_PASSWORD=postgres -e JWT_SECRET="$SUPABASE_JWT" -e JWT_EXP=3600 supabase/postgres:17.6.1.176
for _ in $(seq 60); do psql -h localhost -p 5433 -U supabase_admin postgres -qc 'select 1' >/dev/null 2>&1 && sleep 3 && break; sleep 1; done
for r in supabase_auth_admin supabase_storage_admin authenticator postgres; do psql -h localhost -p 5433 -U supabase_admin postgres -qc "alter role $r with login password 'postgres'"; done
sb_run auth -p 9999:9999 -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://localhost:9999 -e GOTRUE_DB_DRIVER=postgres \
  -e GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:postgres@waypoints-db:5432/postgres -e GOTRUE_SITE_URL=http://localhost -e GOTRUE_DISABLE_SIGNUP=true \
  -e GOTRUE_JWT_SECRET="$SUPABASE_JWT" -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
  -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_RATE_LIMIT_TOKEN_REFRESH=10000 supabase/gotrue:v2.201.0
sb_run rest -p 3001:3000 -e PGRST_DB_URI=postgres://authenticator:postgres@waypoints-db:5432/postgres -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon \
  -e PGRST_JWT_SECRET="$SUPABASE_JWT" postgrest/postgrest:v14.18
sb_run storage -p 5000:5000 -e ANON_KEY="$(sb_key anon)" -e SERVICE_KEY="$(sb_key service_role)" -e POSTGREST_URL=http://waypoints-rest:3000 \
  -e PGRST_JWT_SECRET="$SUPABASE_JWT" -e AUTH_JWT_SECRET="$SUPABASE_JWT" -e DATABASE_URL=postgres://supabase_storage_admin:postgres@waypoints-db:5432/postgres \
  -e FILE_SIZE_LIMIT=52428800 -e STORAGE_BACKEND=file -e FILE_STORAGE_BACKEND_PATH=/var/lib/storage -e TENANT_ID=stub -e REGION=stub -e GLOBAL_S3_BUCKET=stub \
  -e ENABLE_IMAGE_TRANSFORMATION=false supabase/storage-api:v1.112.56
for u in "$SUPABASE_AUTH/health" "$SUPABASE_REST/" "$SUPABASE_STORAGE/status"; do curl -s -o /dev/null --noproxy localhost --retry 40 --retry-delay 1 --retry-all-errors "$u" && echo "ready: $u"; done
