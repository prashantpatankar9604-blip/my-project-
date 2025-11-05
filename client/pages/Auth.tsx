import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, User, Phone, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [otpMode, setOtpMode] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);

  
  const { loginWithPassword, register, loginWithOAuth, checkAuth } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await loginWithPassword(loginData.email, loginData.password);
      if (res.ok) {
        setMessage("Logged in successfully");
        navigate("/");
      } else {
        setError(res.error || "Invalid credentials");
      }
    } catch (e) {
      setError((e as any)?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setMessage("");

    if (registerData.password !== registerData.confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    const res = await register(
      registerData.name,
      registerData.email,
      registerData.phone,
      registerData.password,
    );
    if (res.success) {
      setMessage("Registered and logged in");
      navigate("/");
    } else {
      setError(res.error || "Registration failed");
    }

    setIsLoading(false);
  };

  // Helper: read response body safely even if already read elsewhere
  async function safeReadJson(resp: Response) {
    try {
      // Try standard json read
      return await resp.json();
    } catch (e) {
      try {
        const text = await resp.text();
        return text ? JSON.parse(text) : null;
      } catch (e2) {
        return null;
      }
    }
  }

  const handleGoogle = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await loginWithOAuth("google");
      if (res.ok) {
        // OAuth will redirect; if it returns here, show a message
        setMessage("Redirecting to Google...");
      } else {
        setError(
          res.error || "OAuth login failed. Check provider configuration.",
        );
      }
    } catch (err: any) {
      setError(err?.message || "OAuth error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-plant-sage/10 via-background to-plant-leaf/5 flex items-center justify-center">
      <div className="w-full max-w-3xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardContent>
              <CardHeader>
                <CardTitle>Login</CardTitle>
              </CardHeader>
              {message && (
                <div className="p-2 bg-green-50 text-green-700 mb-2">
                  {message}
                </div>
              )}
              {error && (
                <div className="p-2 bg-red-50 text-red-700 mb-2">{error}</div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label>Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 h-12 w-full"
                      type="email"
                      value={loginData.email}
                      onChange={(e) =>
                        setLoginData({ ...loginData, email: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 pr-10 h-12 w-full"
                      type={showPassword ? "text" : "password"}
                      value={loginData.password}
                      onChange={(e) =>
                        setLoginData({ ...loginData, password: e.target.value })
                      }
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1" disabled={isLoading}>
                    Sign in
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleGoogle}
                  >
                    Sign in with Google
                  </Button>
                </div>

                <div className="mt-4">
                  <div className="text-sm font-medium mb-2">
                    Or continue with
                  </div>
                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={handleGoogle}
                      disabled={isLoading}
                    >
                      Continue with Google
                    </Button>
                  </div>
                </div>

                <div className="text-sm mt-2">
                  <Link to="/forgot" className="text-primary">
                    Forgot password?
                  </Link>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    className="text-sm text-primary underline"
                    onClick={() => {
                      setOtpMode(!otpMode);
                      setError("");
                      setMessage("");
                    }}
                  >
                    {otpMode
                      ? "Use password instead"
                      : "Sign in with OTP (email)"}
                  </button>
                </div>

                {otpMode && (
                  <div className="mt-4 space-y-2">
                    {!otpSent ? (
                      <>
                        <Label>Email for OTP</Label>
                        <Input
                          className="h-12 w-full"
                          type="email"
                          value={otpEmail}
                          onChange={(e) => setOtpEmail(e.target.value)}
                        />
                        <div className="flex space-x-2">
                          <Button
                            onClick={async () => {
                              setOtpLoading(true);
                              setError("");
                              setMessage("");
                              try {
                                const resp = await fetch(
                                  "/api/auth/send-otp-email",
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ email: otpEmail }),
                                  },
                                );
                                const body = await safeReadJson(resp);
                                if (resp.ok) {
                                  setOtpSent(true);
                                  setMessage(body?.message || "OTP sent.");
                                } else {
                                  setError(
                                    body?.message || "Failed to send OTP",
                                  );
                                }
                              } catch (err: any) {
                                setError(err?.message || "Failed to send OTP");
                              } finally {
                                setOtpLoading(false);
                              }
                            }}
                            disabled={otpLoading || !otpEmail}
                          >
                            Send OTP
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setOtpMode(false);
                              setOtpSent(false);
                              setOtpEmail("");
                              setOtpInput("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <Label>Enter OTP</Label>
                        <Input
                          className="h-12 w-full"
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                        />
                        <div className="flex space-x-2">
                          <Button
                            onClick={async () => {
                              setOtpLoading(true);
                              setError("");
                              setMessage("");
                              try {
                                const resp = await fetch(
                                  "/api/auth/verify-otp-email",
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      email: otpEmail,
                                      otp: otpInput,
                                    }),
                                  },
                                );
                                const body = await safeReadJson(resp);
                                if (resp.ok && body && body.token) {
                                  // Server sets httpOnly cookie; trigger auth check
                                  await checkAuth();
                                  setMessage("Logged in via OTP");
                                  navigate("/");
                                  return;
                                } else {
                                  setError(
                                    body?.message || "OTP verification failed",
                                  );
                                }
                              } catch (err: any) {
                                setError(
                                  err?.message || "OTP verification failed",
                                );
                              } finally {
                                setOtpLoading(false);
                              }
                            }}
                            disabled={otpLoading || !otpInput}
                          >
                            Verify OTP
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setOtpSent(false);
                              setOtpInput("");
                            }}
                          >
                            Resend
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}

              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <CardHeader>
                <CardTitle>Create account</CardTitle>
              </CardHeader>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label>Full name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 h-12 w-full"
                      value={registerData.name}
                      onChange={(e) =>
                        setRegisterData({
                          ...registerData,
                          name: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 h-12 w-full"
                      type="email"
                      value={registerData.email}
                      onChange={(e) =>
                        setRegisterData({
                          ...registerData,
                          email: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Phone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 h-12 w-full"
                      value={registerData.phone}
                      onChange={(e) =>
                        setRegisterData({
                          ...registerData,
                          phone: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <Label>Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      className="pl-10 h-12 w-full"
                      type="password"
                      value={registerData.password}
                      onChange={(e) =>
                        setRegisterData({
                          ...registerData,
                          password: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Confirm password</Label>
                  <Input
                    className="h-12 w-full"
                    type="password"
                    value={registerData.confirmPassword}
                    onChange={(e) =>
                      setRegisterData({
                        ...registerData,
                        confirmPassword: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div>
                  <Button
                    type="submit"
                    className="w-full mb-3"
                    disabled={isLoading}
                  >
                    Create account
                  </Button>

                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={handleGoogle}>
                      Sign up with Google
                    </Button>
                  </div>

                </div>

                <div className="text-sm mt-2">
                  Already have an account?{" "}
                  <Link to="/auth" className="text-primary">
                    Sign in
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
