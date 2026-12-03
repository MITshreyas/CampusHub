use axum::{Json, Router, routing::get};
use serde_json::{Value, json};
use std::env;

fn app() -> Router {
    Router::new()
        .route("/", get(home))
        .route("/api/health", get(health))
}

#[tokio::main]
async fn main() {
    let port = env::var("PORT").unwrap_or_else(|_| "8080".to_string());
    let host = env::var("HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
    let address = format!("{host}:{port}");

    let listener = tokio::net::TcpListener::bind(&address)
        .await
        .expect("Failed to bind server");

    println!("CampusHub backend is running!");
    println!("Server: http://{address}");

    axum::serve(listener, app()).await.expect("Server failed");
}

async fn home() -> &'static str {
    "Welcome to CampusHub API!"
}

async fn health() -> Json<Value> {
    Json(json!({
        "status": "online",
        "service": "CampusHub API",
        "version": "0.1.0",
        "backend": "Rust + Axum",
        "database": "pending",
        "ai": "deferred"
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::Body,
        http::{Request, StatusCode},
    };
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    #[tokio::test]
    async fn home_returns_welcome_message() {
        let response = app()
            .oneshot(Request::builder().uri("/").body(Body::empty()).unwrap())
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::OK);
        let body = response.into_body().collect().await.unwrap().to_bytes();
        assert_eq!(&body[..], b"Welcome to CampusHub API!");
    }

    #[tokio::test]
    async fn health_returns_expected_json() {
        let response = app()
            .oneshot(
                Request::builder()
                    .uri("/api/health")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::OK);
        let body = response.into_body().collect().await.unwrap().to_bytes();
        let json: Value = serde_json::from_slice(&body).unwrap();

        assert_eq!(json["status"], "online");
        assert_eq!(json["service"], "CampusHub API");
        assert_eq!(json["version"], "0.1.0");
        assert_eq!(json["backend"], "Rust + Axum");
        assert_eq!(json["database"], "pending");
        assert_eq!(json["ai"], "deferred");
    }
}
