import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity()
export class SettingsEntity {
    @PrimaryColumn()
    provider!: string;

    @Column()
    apiKey!: string;
}
