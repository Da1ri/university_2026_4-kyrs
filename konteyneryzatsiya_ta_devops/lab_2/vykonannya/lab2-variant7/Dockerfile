FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Індивідуальна вимога Варіанту 7: додати змінну ENV APP_NAME, яку застосунок виводить у відповіді
ENV APP_NAME="Flask App v7 - Серебрянський Артем (KN1-B23)"

EXPOSE 5000

CMD ["python", "app.py"]
