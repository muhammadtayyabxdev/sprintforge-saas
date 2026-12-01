import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { config } from "../config/app.config";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../validation/auth.validation";
import { HTTPSTATUS } from "../config/http.config";
import {
  registerUserService,
  requestPasswordResetService,
  resetPasswordService,
} from "../services/auth.service";
import passport from "passport";

export const googleLoginCallback = asyncHandler(
  async (req: Request, res: Response) => {
    const currentWorkspace = req.user?.currentWorkspace;

    if (!currentWorkspace) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`
      );
    }

    return res.redirect(
      `${config.FRONTEND_ORIGIN}/workspace/${currentWorkspace}`
    );
  }
);

export const registerUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = registerSchema.parse({
      ...req.body,
    });

    await registerUserService(body);

    return res.status(HTTPSTATUS.CREATED).json({
      message: "User created successfully",
    });
  }
);

export const loginController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    loginSchema.parse(req.body);

    passport.authenticate(
      "local",
      (
        err: Error | null,
        user: Express.User | false,
        info: { message: string } | undefined
      ) => {
        if (err) {
          return next(err);
        }

        if (!user) {
          return res.status(HTTPSTATUS.UNAUTHORIZED).json({
            message: info?.message || "Invalid email or password",
          });
        }

        req.logIn(user, (loginErr) => {
          if (loginErr) {
            return next(loginErr);
          }

          return res.status(HTTPSTATUS.OK).json({
            message: "Logged in successfully",
            user,
          });
        });
      }
    )(req, res, next);
  }
);

export const logOutController = asyncHandler(
  async (req: Request, res: Response) => {
    const finishLogout = () => {
      req.session = null;
      return res
        .status(HTTPSTATUS.OK)
        .json({ message: "Logged out successfully" });
    };

    // passport@0.5.x req.logout() is synchronous (0 args); 0.6+ accepts a callback
    if (req.logout.length > 0) {
      req.logout((err) => {
        if (err) {
          console.error("Logout error:", err);
          return res
            .status(HTTPSTATUS.INTERNAL_SERVER_ERROR)
            .json({ error: "Failed to log out" });
        }
        return finishLogout();
      });
    } else {
      (req.logout as unknown as () => void)();
      return finishLogout();
    }
  }
);

export const forgotPasswordController = asyncHandler(
  async (req: Request, res: Response) => {
    const { email } = forgotPasswordSchema.parse(req.body);
    const { resetToken } = await requestPasswordResetService(email);

    const isProduction = config.NODE_ENV === "production";

    return res.status(HTTPSTATUS.OK).json({
      message:
        "If an account exists for that email, a 15-minute reset token has been generated.",
      ...(!isProduction && resetToken ? { resetToken } : {}),
    });
  }
);

export const resetPasswordController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = resetPasswordSchema.parse(req.body);
    await resetPasswordService(body);

    return res.status(HTTPSTATUS.OK).json({
      message: "Password updated successfully. You can now sign in.",
    });
  }
);
