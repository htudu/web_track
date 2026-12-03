# Kafka IoT example

This local example runs a single Kafka broker in KRaft mode, a Python producer that publishes simulated sensor readings every five seconds, and a Python consumer that prints them. It is independent of the Flask API and Angular demo; their device data is not updated by these examples.

From the repository root, with Docker running:

```bash
docker compose up --build -d
docker compose logs -f producer consumer
```

Readings are JSON messages on `iot-readings`, keyed by device ID. The consumer commits offsets after printing (or reporting invalid JSON). Restarting the same consumer group resumes at its committed offset; processing can repeat if the consumer stops before a commit. To stop the services while keeping Kafka data, run `docker compose down`. To also delete the stored messages and offsets, run `docker compose down -v`.

To run clients on the host instead, start only Kafka with `docker compose up -d kafka`, install `pip install -r kafka/requirements.txt`, and run `python kafka/consumer.py` and `python kafka/producer.py` in separate terminals. The broker exposes `127.0.0.1:9092` to the host and `kafka:19092` to containers. Set `KAFKA_BOOTSTRAP_SERVERS`, `KAFKA_TOPIC`, or `KAFKA_GROUP_ID` to change the defaults. Use a different consumer group to read from the beginning; consumers in the same group share partitions. Topic auto-creation is enabled for this local demo.

The broker uses plaintext and a single node; this configuration is intended for local development.

