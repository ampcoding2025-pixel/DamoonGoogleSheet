import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const cfg = {
  baseUrl: process.env.SEPIDAR_BASE_URL || "",
  stockCode: process.env.SEPIDAR_STOCK_CODE || "1",
  pageSize: 100,
  preferredEndpoint: "GetInventory",
  endpoints: {
    GetInventory: "/V2/GetInventory",
    FindItemInventory: "/Woo/FindItemInventory",
    GetItemList: "/Woo/GetItemList",
  },
  note: "Headers: Token + password. Prefer GetInventory. Secrets via env only.",
};
await p.externalConnection.upsert({
  where: { provider_name: { provider: "sepidar", name: "Sepidar Stock" } },
  create: {
    provider: "sepidar",
    name: "Sepidar Stock",
    enabled: false,
    config: cfg,
    secretsRef: "env:SEPIDAR_TOKEN,SEPIDAR_PASSWORD",
  },
  update: {
    config: cfg,
    secretsRef: "env:SEPIDAR_TOKEN,SEPIDAR_PASSWORD",
  },
});
console.log("updated");
await p.$disconnect();
