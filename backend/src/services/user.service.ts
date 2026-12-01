import MemberModel from "../models/member.model";
import UserModel from "../models/user.model";
import { BadRequestException } from "../utils/appError";

export const getCurrentUserService = async (userId: string) => {
  const user = await UserModel.findById(userId)
    .populate("currentWorkspace")
    .select("-password");

  if (!user) {
    throw new BadRequestException("User not found");
  }

  // Auto-repair stale/null currentWorkspace if the user still belongs to a workspace
  if (!user.currentWorkspace) {
    const fallbackMembership = await MemberModel.findOne({ userId })
      .sort({ createdAt: 1 })
      .lean();
    if (fallbackMembership?.workspaceId) {
      user.currentWorkspace = fallbackMembership.workspaceId;
      await user.save();
      await user.populate("currentWorkspace");
    }
  }

  return {
    user,
  };
};
