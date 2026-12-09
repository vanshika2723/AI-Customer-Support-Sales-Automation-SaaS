
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, LoaderCircle, Mail } from "lucide-react";
import API from "../services/api";

function VerifyEmail() {
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    const verifyAccount = async () => {
      const token = searchParams.get("token");

      if (!token) {
        setStatus("error");
        setMessage("Verification token is missing. Please check your email link.");
        return;
      }

      try {
        const response = await API.post("/auth/verify-email", {
          token,
        });

        setStatus("success");
        setMessage(
          response.data.message || "Your email has been verified successfully."
        );
      } catch (error) {
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Email verification failed. Please try again."
        );
      }
    };

    verifyAccount();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-[#F1F6F8] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-100 p-8 text-center">
        <div className="flex justify-center mb-5">
          {status === "loading" && (
            <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
              <LoaderCircle className="w-9 h-9 text-[#087E8B] animate-spin" />
            </div>
          )}

          {status === "success" && (
            <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
          )}

          {status === "error" && (
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
              <XCircle className="w-10 h-10 text-red-600" />
            </div>
          )}
        </div>

        <h1 className="text-2xl font-bold text-[#123047] mb-3">
          {status === "loading"
            ? "Verifying Email"
            : status === "success"
              ? "Email Verified!"
              : "Verification Failed"}
        </h1>

        <p className="text-slate-600 text-sm leading-6 mb-7">
          {message}
        </p>

        {status === "success" && (
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 w-full bg-[#087E8B] hover:bg-[#066874] text-white font-semibold py-3 rounded-lg transition"
          >
            <Mail size={18} />
            Continue to Login
          </Link>
        )}

        {status === "error" && (
          <Link
            to="/login"
            className="inline-flex items-center justify-center w-full bg-[#123047] hover:bg-[#1b455f] text-white font-semibold py-3 rounded-lg transition"
          >
            Go to Login
          </Link>
        )}

        {status === "loading" && (
          <p className="text-xs text-slate-400">
            Please wait. Do not close this page.
          </p>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;
