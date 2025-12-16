"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClient = getClient;
const client_1 = require("@temporalio/client");
const shared_1 = require("../shared");
let client;
async function getClient() {
    if (client) {
        return client;
    }
    const connection = await client_1.Connection.connect({
        address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
    });
    client = new client_1.Client({
        connection,
        namespace: shared_1.namespace
    });
    return client;
}
//# sourceMappingURL=temporal-client.js.map