import os
import boto3
from dotenv import load_dotenv

load_dotenv()

# Backblaze B2 speaks the same S3 API that AWS S3 does, so we use boto3
# (the standard AWS SDK) but point it at Backblaze's endpoint instead.
s3_client = boto3.client(
    "s3",
    endpoint_url=f"https://{os.getenv('B2_ENDPOINT')}",
    aws_access_key_id=os.getenv("B2_KEY_ID"),
    aws_secret_access_key=os.getenv("B2_APPLICATION_KEY"),
)

BUCKET_NAME = os.getenv("B2_BUCKET_NAME")


def _object_key(user_id: int, filename: str) -> str:
    """
    Builds the storage path for a file, mirroring the old local structure
    (data/<user_id>/<filename>) but as an object key instead of a folder path.
    """
    return f"{user_id}/{filename}"


def upload_file(user_id: int, filename: str, file_obj) -> None:
    """Uploads a file-like object (e.g. from FastAPI's UploadFile.file) to B2."""
    key = _object_key(user_id, filename)
    s3_client.upload_fileobj(file_obj, BUCKET_NAME, key)


def download_file(user_id: int, filename: str, destination_path: str) -> None:
    """Downloads a file from B2 to a local path (used for temp files the RAG pipeline needs to read)."""
    key = _object_key(user_id, filename)
    s3_client.download_file(BUCKET_NAME, key, destination_path)


def file_exists(user_id: int, filename: str) -> bool:
    key = _object_key(user_id, filename)
    try:
        s3_client.head_object(Bucket=BUCKET_NAME, Key=key)
        return True
    except s3_client.exceptions.ClientError:
        return False


def delete_file(user_id: int, filename: str) -> None:
    key = _object_key(user_id, filename)
    s3_client.delete_object(Bucket=BUCKET_NAME, Key=key)


def rename_file(user_id: int, old_filename: str, new_filename: str) -> None:
    """
    B2/S3 has no native 'rename' — you copy to the new key, then delete
    the old one. Two operations instead of one, but same end result.
    """
    old_key = _object_key(user_id, old_filename)
    new_key = _object_key(user_id, new_filename)
    s3_client.copy_object(
        Bucket=BUCKET_NAME,
        CopySource={"Bucket": BUCKET_NAME, "Key": old_key},
        Key=new_key,
    )
    s3_client.delete_object(Bucket=BUCKET_NAME, Key=old_key)


def get_file_bytes(user_id: int, filename: str) -> bytes:
    """Reads a file's raw bytes directly into memory (used for serving the PDF to the frontend viewer)."""
    key = _object_key(user_id, filename)
    response = s3_client.get_object(Bucket=BUCKET_NAME, Key=key)
    return response["Body"].read()