from openai import OpenAI
# AIzaSyA454DwNHMiJ7WvQYMIVV7_p0Z84Pr7GIk
client = OpenAI()
# key_VjssxLXscrEohJ75
response = client.responses.create(
    model="gpt-6.2-astra",
    instructions="You are a senior software architect.",
    input="what is distributed system?"
)

print(response.output_text)