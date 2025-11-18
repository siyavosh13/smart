# ---------- مرحله Build (React + Vite) ----------
FROM node:20-alpine AS build

WORKDIR /app

# اول فقط package.json رو کپی می‌کنیم
COPY package*.json ./

# چون package-lock.json نداریم از npm install استفاده می‌کنیم (نه npm ci)
RUN npm install

# بقیه کدهای پروژه
COPY . .

# تنظیم آدرس API در زمان build (قابل‌تغییر از docker-compose)
ARG VITE_API_BASE=http://app:8000
ENV VITE_API_BASE=$VITE_API_BASE

# build نهایی فرانت
RUN npm run build

# ---------- مرحله Serve با Nginx ----------
FROM nginx:1.27-alpine

# خروجی build را در nginx کپی می‌کنیم
COPY --from=build /app/dist /usr/share/nginx/html

# کانفیگ ساده برای SPA (React Router): هر روتی بره روی index.html
RUN printf 'server {\n  listen 80;\n  server_name _;\n  root /usr/share/nginx/html;\n  location / {\n    try_files $uri /index.html;\n  }\n}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
