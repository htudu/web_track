"""Publish sample IoT sensor readings to Kafka."""
import json
import os
import random
import time
from datetime import datetime, timezone

from kafka import KafkaProducer


def main():
    producer = KafkaProducer(
        bootstrap_servers="127.0.0.1:9092",
        key_serializer=lambda key: key.encode("utf-8"),
        value_serializer=lambda value: json.dumps(value).encode("utf-8"),
        acks="all",
    )
    topic = os.getenv("KAFKA_TOPIC", "iot-readings")
    try:
        while True:
            device_id, kind, unit, value = random.choice([
                ("temp-1", "temperature", "°C", round(random.uniform(20, 30), 1)),
                ("humidity-1", "humidity", "%", round(random.uniform(40, 75), 1)),
            ])
            reading = {"deviceId": device_id, "kind": kind, "value": value,
                       "unit": unit, "timestamp": datetime.now(timezone.utc).isoformat()}
            metadata = producer.send(topic, key=device_id, value=reading).get(timeout=30)
            print(f"Published {reading} to {metadata.topic}[{metadata.partition}] offset {metadata.offset}", flush=True)
            time.sleep(5)
    except KeyboardInterrupt:
        pass
    finally:
        producer.close()


if __name__ == "__main__":
    main()

