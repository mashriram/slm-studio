import "reflect-metadata";
import { DataSource } from "typeorm";
import { SettingsEntity } from "@/entities/SettingsEntity";

// It's a best practice in dev to not re-instantiate DataSource on hot reloads
const globalForTypeORM = global as unknown as {
    localDataSource: DataSource | undefined;
};

export const localDataSource =
    globalForTypeORM.localDataSource ||
    new DataSource({
        type: "sqlite",
        database: "./app.sqlite",
        synchronize: true, // Auto-create tables (good for dev)
        logging: false,
        entities: [SettingsEntity],
        subscribers: [],
        migrations: [],
    });

if (process.env.NODE_ENV !== "production") {
    globalForTypeORM.localDataSource = localDataSource;
}

export async function getDataSource() {
    if (!localDataSource.isInitialized) {
        await localDataSource.initialize();
    }
    return localDataSource;
}
