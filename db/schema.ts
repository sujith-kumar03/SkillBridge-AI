import {sqliteTable,integer,text} from "drizzle-orm/sqlite-core";
export const analyses=sqliteTable('analyses',{id:integer('id').primaryKey({autoIncrement:true}),owner:text('owner').notNull(),payload:text('payload').notNull(),revision:integer('revision').notNull().default(0)})
