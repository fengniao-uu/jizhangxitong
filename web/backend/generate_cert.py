#!/usr/bin/env python3
"""生成自签名SSL证书，用于本地HTTPS开发环境"""
import os
import sys
from pathlib import Path
from datetime import datetime, timedelta

try:
    from cryptography import x509
    from cryptography.x509 import IPAddress
    import ipaddress
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
except ImportError:
    print("[ERROR] 需要先安装 cryptography 库:")
    print("  pip install cryptography")
    sys.exit(1)


def generate_cert(cert_dir: Path, common_name: str = "localhost"):
    """生成自签名证书"""
    # 生成私钥
    key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )

    # 生成证书
    subject = issuer = x509.Name([
        x509.NameAttribute(NameOID.COUNTRY_NAME, "CN"),
        x509.NameAttribute(NameOID.STATE_OR_PROVINCE_NAME, "Beijing"),
        x509.NameAttribute(NameOID.LOCALITY_NAME, "Beijing"),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Smart Accounting"),
        x509.NameAttribute(NameOID.COMMON_NAME, common_name),
    ])

    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(datetime.utcnow())
        .not_valid_after(datetime.utcnow() + timedelta(days=3650))  # 10年
        .add_extension(
            x509.SubjectAlternativeName([
                x509.DNSName("localhost"),
                x509.DNSName("*." + common_name),
                x509.IPAddress(ipaddress.IPv4Address("127.0.0.1")),
            ]),
            critical=False,
        )
        .sign(key, hashes.SHA256())
    )

    # 保存证书
    cert_path = cert_dir / "server.crt"
    key_path = cert_dir / "server.key"

    with open(cert_path, "wb") as f:
        f.write(cert.public_bytes(serialization.Encoding.PEM))

    with open(key_path, "wb") as f:
        f.write(key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.TraditionalOpenSSL,
            encryption_algorithm=serialization.NoEncryption(),
        ))

    return cert_path, key_path


def main():
    cert_dir = Path(__file__).parent / "ssl_certs"
    cert_dir.mkdir(exist_ok=True)

    cert_path, key_path = generate_cert(cert_dir)

    print(f"[INFO] 证书已生成:")
    print(f"  证书: {cert_path}")
    print(f"  ˽Կ: {key_path}")
    print()
    print("[INFO] 使用方法:")
    print("  export SSL_CERTFILE=backend/ssl_certs/server.crt")
    print("  export SSL_KEYFILE=backend/ssl_certs/server.key")
    print("  python app.py")
    print()
    print("[INFO] iOS Safari 访问: https://localhost:5001")
    print("[INFO] 首次访问需手动信任证书:")
    print("  设置 > 通用 > VPN与设备管理 > 信任 Smart Accounting")


if __name__ == "__main__":
    main()
