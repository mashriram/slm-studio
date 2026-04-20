import { NextResponse } from "next/server";
import { getDataSource } from "@/lib/data-source";
import { SettingsEntity } from "@/entities/SettingsEntity";

export async function GET() {
    try {
        const db = await getDataSource();
        const settingsRepo = db.getRepository(SettingsEntity);
        const allSettings = await settingsRepo.find();
        return NextResponse.json(allSettings);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { provider, apiKey } = await req.json();
        const db = await getDataSource();
        const settingsRepo = db.getRepository(SettingsEntity);

        let setting = await settingsRepo.findOne({ where: { provider } });
        if (setting) {
            setting.apiKey = apiKey;
        } else {
            setting = settingsRepo.create({ provider, apiKey });
        }
        await settingsRepo.save(setting);

        return NextResponse.json({ success: true, setting });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
