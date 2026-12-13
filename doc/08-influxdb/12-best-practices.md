# 12. Best Practices - InfluxDB

## 1. Schema Design

### ✅ DO: Use Tags for Filtered Fields

```flux
temperature,location=living-room value=22.5
// location is a tag (indexed)
```

### ✅ DO: Use Fields for Values

```flux
temperature value=22.5,humidity=65.0
// value and humidity are fields
```

## 2. Performance

### ✅ DO: Use Downsampling for Historical Data

```flux
CREATE CONTINUOUS QUERY "downsample_5m" ON "sensors"
BEGIN
  SELECT mean(*) INTO "sensors"."one_year"."temperature"
  FROM "sensors"."autogen"."temperature"
  GROUP BY time(5m), *
END
```

---

**Previous:** [03. Concepts](03-concepts.md)
