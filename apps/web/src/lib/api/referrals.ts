import { request } from "@/lib/api/client";

export type ReferralCode = {
  id: string;
  lead_id: string;
  lead_name: string | null;
  lead_email: string | null;
  code: string;
  clicks: number;
  signups: number;
  created_at: string;
  unlocked_rewards: string[];
};

export type RewardRule = {
  id: string;
  name: string;
  milestone_referrals: number;
  reward_description: string;
  created_at: string;
};

export function listReferrals(): Promise<ReferralCode[]> {
  return request<ReferralCode[]>("/referrals");
}

export function createReferral(leadId: string): Promise<ReferralCode> {
  return request<ReferralCode>("/referrals", {
    method: "POST",
    body: JSON.stringify({ lead_id: leadId }),
  });
}

export function listRewardRules(): Promise<RewardRule[]> {
  return request<RewardRule[]>("/referrals/reward-rules");
}

export function createRewardRule(
  name: string,
  milestoneReferrals: number,
  rewardDescription: string
): Promise<RewardRule> {
  return request<RewardRule>("/referrals/reward-rules", {
    method: "POST",
    body: JSON.stringify({
      name,
      milestone_referrals: milestoneReferrals,
      reward_description: rewardDescription,
    }),
  });
}
