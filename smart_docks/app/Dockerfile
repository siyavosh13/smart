FROM python:3.11-slim

# محل کار داخل کانتینر
WORKDIR /app

# نصب نیازهای سیستمی پایه
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
 && rm -rf /var/lib/apt/lists/*

# نصب پکیج‌های پایتون
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# کپی کل فایل‌های پروژه داخل کانتینر
COPY . .

# پورت FastAPI
EXPOSE 8000

# اجرای سرور FastAPI
# مهم: نام باید main:app باشد (چون داخل main.py ما app = FastAPI ساختیم)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
