provider "aws" {
  region = "us-east-1"
}

resource "aws_vpc" "erp_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "erp-vpc"
  }
}

resource "aws_db_instance" "postgres_db" {
  allocated_storage    = 20
  engine               = "postgres"
  engine_version       = "17"
  instance_class       = "db.t4g.micro"
  db_name              = "enterprise_erp"
  username             = "postgres"
  password             = "root_secure_pass_2026"
  parameter_group_name = "default.postgres17"
  skip_final_snapshot  = true

  tags = {
    Name = "erp-rds-postgres"
  }
}

resource "aws_elasticache_cluster" "redis_cache" {
  cluster_id           = "erp-redis"
  engine               = "redis"
  node_type            = "cache.t4g.micro"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  port                 = 6379

  tags = {
    Name = "erp-redis-cache"
  }
}
