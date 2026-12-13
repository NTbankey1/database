from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional, Literal

ActionType = Literal["click", "view", "purchase"]
"""
Kiểu dữ liệu Literal cho các hành động (action) của người dùng trong hệ thống.

Định nghĩa:
    Type alias sử dụng Literal type để giới hạn các giá trị hợp lệ cho trường 'action'
    trong các activity models. Đảm bảo type safety và tính nhất quán dữ liệu.

Giá trị hợp lệ:
    - "click": Người dùng đã click vào một phần tử UI (button, link, card, etc.)
    - "view": Người dùng đã xem một trang/nội dung nào đó
    - "purchase": Người dùng đã thực hiện giao dịch mua hàng

Mục đích:
    - Đảm bảo tính nhất quán dữ liệu trong toàn bộ hệ thống
    - Cung cấp type hints rõ ràng cho IDE và type checkers (mypy, pylance)
    - Ngăn chặn các giá trị không hợp lệ được nhập vào hệ thống
    - Tự động generate OpenAPI schema với enum values cho API documentation

Ví dụ sử dụng:
    ```python
    # Hợp lệ
    action: ActionType = "click"
    action: ActionType = "view"
    action: ActionType = "purchase"
    
    # Lỗi type checking
    action: ActionType = "invalid"  # Type error
    action: ActionType = "Click"    # Case-sensitive, không hợp lệ
    ```

Lưu ý quan trọng:
    - Đây là một Literal type, không phải một class hay enum
    - Các giá trị phải khớp chính xác (case-sensitive)
    - Khi thêm action mới, cần:
      1. Cập nhật type này
      2. Có thể cần migration dữ liệu cũ
      3. Cập nhật business logic xử lý các action
      4. Cập nhật API documentation

Xem thêm:
    - ActivityCreate: Model sử dụng ActionType cho input
    - ActivityRead: Model sử dụng ActionType cho output
"""

class ActivityCreate(BaseModel):
    """
    Pydantic model cho request body khi tạo activity mới.

    Model này đại diện cho dữ liệu đầu vào từ client khi tạo một activity record
    mới trong hệ thống. Được sử dụng làm request body trong FastAPI endpoint
    POST /activities và tự động validate, serialize/deserialize dữ liệu.

    Attributes:
        user_id: ID của người dùng thực hiện hành động.
        action: Loại hành động đã được thực hiện.
        metadata: Dữ liệu bổ sung tùy chọn về hoạt động.

    Validation:
        - Tự động validate type và required fields khi khởi tạo
        - Raise ValidationError nếu dữ liệu không hợp lệ
        - FastAPI tự động validate request body theo schema này

    OpenAPI Schema:
        Model này tự động generate OpenAPI schema với:
        - user_id: integer (required)
        - action: enum["click", "view", "purchase"] (required)
        - metadata: object (optional, nullable)

    Example JSON Request Body:
        ```json
        {
            "user_id": 123,
            "action": "click",
            "metadata": {
                "url": "/products/456",
                "element": "add-to-cart-button",
                "product_id": 456
            }
        }
        ```

    Example HTTP Request:
        ```http
        POST /activities HTTP/1.1
        Content-Type: application/json

        {
            "user_id": 123,
            "action": "view",
            "metadata": {
                "page": "/products",
                "duration_seconds": 45
            }
        }
        ```

    Example Response (ActivityRead):
        ```json
        {
            "id": "507f1f77bcf86cd799439011",
            "user_id": 123,
            "action": "view",
            "metadata": {
                "page": "/products",
                "duration_seconds": 45
            },
            "created_at": "2024-01-15T10:30:00Z"
        }
        ```

    Raises:
        ValidationError: Khi:
            - user_id không phải là số nguyên
            - action không nằm trong ["click", "view", "purchase"]
            - metadata không phải là dictionary (nếu được cung cấp)
            - Thiếu các trường bắt buộc

    See Also:
        ActivityRead: Model cho response khi đọc activity
        ActionType: Type definition cho action field

    Note:
        - Model này không chứa 'id' hoặc 'created_at' vì chúng được tự động
          tạo bởi hệ thống khi lưu vào MongoDB
        - Metadata nên tuân theo một schema nhất quán để dễ query và phân tích
        - Nếu metadata là None, sẽ được convert thành {} khi lưu vào database
    """
    user_id: int = Field(
        ...,
        description="ID của người dùng thực hiện hành động",
        example=123,
        gt=0,
    )
    action: ActionType = Field(
        ...,
        description="Loại hành động đã được thực hiện",
        example="click",
    )
    metadata: Optional[dict] = Field(
        default=None,
        description="Dữ liệu bổ sung tùy chọn về hoạt động (URL, product_id, etc.)",
        example={"url": "/products/456", "element": "button"},
    )

class ActivityRead(BaseModel):
    """
    Pydantic model cho response khi đọc activity từ database.

    Model này đại diện cho dữ liệu đầu ra khi truy vấn một activity từ MongoDB.
    Được sử dụng làm response_model trong các FastAPI GET endpoints để đảm bảo
    format response nhất quán và tự động serialize thành JSON.

    Attributes:
        id: String representation của MongoDB ObjectId.
        user_id: ID của người dùng đã thực hiện hành động.
        action: Loại hành động đã được ghi lại.
        metadata: Dữ liệu bổ sung về hoạt động (nếu có).
        created_at: Timestamp UTC của thời điểm activity được tạo.

    Relationship:
        Model này bao gồm tất cả fields của ActivityCreate cộng thêm:
        - id: Được tự động tạo bởi MongoDB khi insert
        - created_at: Được set bởi hệ thống khi tạo activity

    OpenAPI Schema:
        Model này tự động generate OpenAPI schema với:
        - id: string (required, format: ObjectId string)
        - user_id: integer (required)
        - action: enum["click", "view", "purchase"] (required)
        - metadata: object (optional, nullable)
        - created_at: string (required, format: date-time, UTC)

    Example JSON Response:
        ```json
        {
            "id": "507f1f77bcf86cd799439011",
            "user_id": 123,
            "action": "click",
            "metadata": {
                "url": "/products/456",
                "element": "add-to-cart-button",
                "product_id": 456
            },
            "created_at": "2024-01-15T10:30:00Z"
        }
        ```

    Example HTTP Response:
        ```http
        HTTP/1.1 200 OK
        Content-Type: application/json

        {
            "id": "507f1f77bcf86cd799439011",
            "user_id": 123,
            "action": "purchase",
            "metadata": {
                "order_id": 789,
                "total_amount": 99.99,
                "currency": "USD"
            },
            "created_at": "2024-01-15T10:30:00Z"
        }
        ```

    Usage in FastAPI:
        ```python
        @app.get("/activities", response_model=List[ActivityRead])
        async def list_activities():
            db = get_db()
            return await crud.list_activities(db)

        @app.get("/activities/user/{user_id}", response_model=List[ActivityRead])
        async def list_user_activities(user_id: int):
            db = get_db()
            return await crud.list_user_activities(db, user_id)

        @app.post("/activities", response_model=ActivityRead, status_code=201)
        async def create_activity(payload: ActivityCreate):
            db = get_db()
            return await crud.create_activity(
                db, payload.user_id, payload.action, payload.metadata
            )
        ```

    Raises:
        ValidationError: Khi:
            - id không phải là string hợp lệ
            - user_id không phải là số nguyên
            - action không nằm trong ["click", "view", "purchase"]
            - created_at không phải là datetime object hợp lệ
            - metadata không phải là dictionary (nếu được cung cấp)

    See Also:
        ActivityCreate: Model cho request body khi tạo activity
        ActionType: Type definition cho action field

    Note:
        - Field 'id' là string representation của MongoDB ObjectId (24 hex chars)
        - created_at luôn ở UTC timezone (datetime.utcnow())
        - Khi query từ MongoDB, ObjectId được convert sang string trong crud._to_read()
        - Metadata có thể là None hoặc empty dict {} tùy vào lúc tạo
        - Model này được sử dụng làm response_model để đảm bảo type safety và
          tự động generate OpenAPI documentation
    """
    id: str = Field(
        ...,
        description="Định danh duy nhất của activity (MongoDB ObjectId dạng string)",
        example="507f1f77bcf86cd799439011",
    )
    user_id: int = Field(
        ...,
        description="ID của người dùng đã thực hiện hành động",
        example=123,
        gt=0,
    )
    action: ActionType = Field(
        ...,
        description="Loại hành động đã được ghi lại",
        example="click",
    )
    metadata: Optional[dict] = Field(
        default=None,
        description="Dữ liệu bổ sung về hoạt động (nếu có)",
        example={"url": "/products/456", "element": "button"},
    )
    created_at: datetime = Field(
        ...,
        description="Timestamp UTC của thời điểm activity được tạo",
        example=datetime(2024, 1, 15, 10, 30, 0),
    )
