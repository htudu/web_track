"""Consume and display IoT sensor readings from Kafka."""
import json
import os

from kafka import KafkaConsumer


def main():
    consumer = KafkaConsumer(
        os.getenv("KAFKA_TOPIC", "iot-readings"),
        bootstrap_servers="127.0.0.1:9092",
        group_id=os.getenv("KAFKA_GROUP_ID", "iot-readings-consumers"),
        auto_offset_reset="earliest",
        enable_auto_commit=False,
    )
    try:
        for message in consumer:
            try:
                reading = json.loads(message.value.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                print(f"Skipping invalid message at {message.partition}:{message.offset}: {exc}", flush=True)
            else:
                print(f"Received {reading} from {message.topic}[{message.partition}] offset {message.offset}", flush=True)
            consumer.commit()
    except KeyboardInterrupt:
        pass
    finally:
        consumer.close()


if __name__ == "__main__":
    main()

