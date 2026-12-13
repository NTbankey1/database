graph TD
  A[Client Requests] -->|HTTP /api/*| B[Express App]
  B --> C[Global Middleware\nhelmet, cors, express.json, morgan]
  C --> D[Route Handler\n/api/todos]
  D --> E[Todo Model\nMongoose]
  E --> F[(MongoDB)]
  D -.-> G[Error Middleware\nnotFound, errorHandler]
