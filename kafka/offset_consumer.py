from kafka import KafkaConsumer, TopicPartition

consumer = KafkaConsumer(
    bootstrap_servers="127.0.0.1:9092",
    enable_auto_commit=False,
)

