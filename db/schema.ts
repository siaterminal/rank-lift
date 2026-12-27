import { sqliteTable, text, integer, uniqueIndex, index } from "drizzle-orm/sqlite-core";
export const campaigns = sqliteTable("campaigns", {
  id:text("id").primaryKey(), owner:text("owner").notNull(), name:text("name").notNull(),
  description:text("description").notNull(), offer:text("offer").notNull(),
  evidence:text("evidence").notNull(), demo:integer("demo").notNull(),
  createdAt:integer("created_at").notNull(), endsAt:integer("ends_at").notNull(),
  target:integer("target").notNull(), baseline:integer("baseline").notNull(), mde:integer("mde").notNull(),
},(t)=>[index("campaign_owner").on(t.owner)]);
export const participants = sqliteTable("participants", {
  id:text("id").primaryKey(), campaign:text("campaign").notNull().references(()=>campaigns.id),
  tokenHash:text("token_hash").notNull(), arm:text("arm").notNull(), code:text("code").notNull(),
  joinedAt:integer("joined_at").notNull(), claimedAt:integer("claimed_at"), redeemedAt:integer("redeemed_at"),
},(t)=>[uniqueIndex("campaign_token").on(t.campaign,t.tokenHash),uniqueIndex("coupon_code").on(t.code),index("campaign_participant").on(t.campaign)]);
export const apiCache = sqliteTable("api_cache", {
  key:text("key").primaryKey(), value:text("value").notNull(), savedAt:integer("saved_at").notNull()
});

// Public, consented online choice studies are separate from coupon experiments.
export const choiceStudies=sqliteTable("choice_studies",{
 id:text("id").primaryKey(), snapshot:text("snapshot").notNull(),createdAt:integer("created_at").notNull(),endsAt:integer("ends_at").notNull(),
});
export const choiceVotes=sqliteTable("choice_votes",{
 id:text("id").primaryKey(),study:text("study").notNull().references(()=>choiceStudies.id),
 tokenHash:text("token_hash").notNull(),arm:text("arm").notNull(),side:integer("side").notNull(),
 joinedAt:integer("joined_at").notNull(),choice:text("choice"),votedAt:integer("voted_at"),test:integer("test").notNull(),
},t=>[uniqueIndex("choice_study_token").on(t.study,t.tokenHash,t.test),index("choice_study_group").on(t.study,t.test,t.arm)]);
