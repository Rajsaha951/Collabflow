import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 50,
  duration: "1m",
};

export default function () {
  const payload = JSON.stringify({
    email: "loadtest@collabflow.com",
    password: "Test123@",
  });

  const params = {
    headers: {
      "Content-Type": "application/json",
    },
  };

  const res = http.post(
    "http://localhost:5000/api/auth/login",
    payload,
    params
  );

  check(res, {
    "login success": (r) => r.status === 200 || r.status === 429,
  });

  sleep(1);
}