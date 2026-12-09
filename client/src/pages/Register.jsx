
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  UserRound,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await register(
        formData.fullName,
        formData.email,
        formData.password
      );

      setRegisteredEmail(
        response?.email || formData.email.trim().toLowerCase()
      );

      setVerificationSent(true);
    } catch (err) {
      if (err.response?.data?.accountCreated) {
        setRegisteredEmail(formData.email.trim().toLowerCase());
        setError(
          "Your account was created, but the verification email could not be sent. Please contact support."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Registration failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      <div className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-600 p-2.5">
            <Bot size={27} />
          </div>
          <span className="text-2xl font-bold">VIRELEO Assist</span>
        </div>

        <div className="max-w-lg">
          <span className="text-sm font-semibold uppercase tracking-widest text-violet-400">
            Get Started Today
          </span>
          <h1 className="mt-5 text-5xl font-bold leading-tight">
            Build better
            <span className="text-violet-400">
              {" "}customer relationships.
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-300">
            Create your workspace and bring intelligent customer support,
            conversations and lead management together.
          </p>
        </div>

        <p className="text-sm text-slate-400">
          © 2026 VIRELEO Assist. All rights reserved.
        </p>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-violet-600 p-2.5 text-white">
              <Bot size={25} />
            </div>
            <span className="text-xl font-bold text-slate-900">
              VIRELEO Assist
            </span>
          </div>

          {verificationSent ? (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
                <CheckCircle2 size={42} className="text-green-600" />
              </div>

              <h2 className="text-3xl font-bold text-slate-900">
                Check your inbox!
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-600">
                Your account has been created. We have sent a verification
                link to:
              </p>

              <p className="mt-2 break-all font-semibold text-violet-700">
                {registeredEmail}
              </p>

              <p className="mt-4 text-sm leading-7 text-slate-500">
                Open the email and click the verification link. The link
                expires in 30 minutes. After verification, you can sign in.
              </p>

              <Link
                to="/login"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-700"
              >
                Continue to Login
                <ArrowRight size={19} />
              </Link>

              <p className="mt-5 text-xs text-slate-400">
                If you don't see the email, check your spam folder.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900">
                  Create your account
                </h2>
                <p className="mt-2 text-slate-500">
                  Join VIRELEO Assist and get started.
                </p>
              </div>

              {error && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full Name
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 px-4 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
                    <UserRound size={19} className="text-slate-400" />
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Your full name"
                      minLength={2}
                      maxLength={100}
                      required
                      className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email Address
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 px-4 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
                    <Mail size={19} className="text-slate-400" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      required
                      className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 px-4 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
                    <Lock size={19} className="text-slate-400" />
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      maxLength={128}
                      required
                      className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Confirm Password
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 px-4 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
                    <Lock size={19} className="text-slate-400" />
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter your password"
                      required
                      className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={19} />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-violet-600 hover:text-violet-700"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
