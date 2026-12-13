import { Client } from "@elastic/elasticsearch";
import * as dotenv from "dotenv";

dotenv.config();

const elasticsearchNode =
  process.env.ELASTICSEARCH_NODE || "http://localhost:9200";

export const esClient = new Client({
  node: elasticsearchNode,
  auth:
    process.env.ELASTICSEARCH_USERNAME && process.env.ELASTICSEARCH_PASSWORD
      ? {
        username: process.env.ELASTICSEARCH_USERNAME,
        password: process.env.ELASTICSEARCH_PASSWORD,
      }
      : undefined,
});

export const initializeIndex = async () => {
  const indexName = "articles";

  try {
    // Check if index exists
    const exists = await esClient.indices.exists({ index: indexName });

    if (exists) {
      console.log(`Index "${indexName}" already exists`);
      return;
    }

    // Create index with mappings
    await esClient.indices.create({
      index: indexName,
      body: {
        settings: {
          number_of_shards: 1,
          number_of_replicas: 0,
          analysis: {
            analyzer: {
              autocomplete: {
                type: "custom",
                tokenizer: "standard",
                filter: ["lowercase", "autocomplete_filter"],
              },
              autocomplete_search: {
                type: "custom",
                tokenizer: "standard",
                filter: ["lowercase"],
              },
            },
            filter: {
              autocomplete_filter: {
                type: "edge_ngram",
                min_gram: 2,
                max_gram: 20,
              },
            },
          },
        },
        mappings: {
          properties: {
            id: { type: "keyword" },
            title: {
              type: "text",
              analyzer: "autocomplete",
              search_analyzer: "autocomplete_search",
              fields: {
                keyword: { type: "keyword" },
              },
            },
            content: {
              type: "text",
              analyzer: "standard",
            },
            author: {
              type: "text",
              fields: {
                keyword: { type: "keyword" },
              },
            },
            tags: { type: "keyword" },
            category: { type: "keyword" },
            publishedAt: { type: "date" },
            views: { type: "integer" },
            likes: { type: "integer" },
          },
        },
      },
    });

    console.log(`Index "${indexName}" created successfully`);
  } catch (error) {
    console.error("Error initializing index:", error);
    throw error;
  }
};

export const checkConnection = async (): Promise<boolean> => {
  try {
    await esClient.ping();
    console.log("✅ Elasticsearch connection successful");
    return true;
  } catch (error) {
    console.error("❌ Elasticsearch connection failed:", error);
    return false;
  }
};
