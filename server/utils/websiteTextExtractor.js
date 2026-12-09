
const cheerio = require("cheerio");
const dns = require("dns").promises;
const net = require("net");

const MAX_CONTENT_LENGTH = 100000;
const TIMEOUT_MS = 10000;

const isPrivateIPv4 = (ip) => {
  const parts = ip.split(".").map(Number);

  if (parts.length !== 4 || parts.some((part) => part < 0 || part > 255)) {
    return true;
  }

  const [a, b] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
};

const isPrivateIP = (ip) => {
  const version = net.isIP(ip);

  if (version === 4) return isPrivateIPv4(ip);

  if (version === 6) {
    const normalized = ip.toLowerCase();

    return (
      normalized === "::" ||
      normalized === "::1" ||
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb") ||
      normalized.startsWith("::ffff:")
    );
  }

  return true;
};

const validatePublicUrl = async (value) => {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Please provide a valid website URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed.");
  }

  if (url.username || url.password) {
    throw new Error("URLs containing credentials are not allowed.");
  }

  if (url.port && !["80", "443"].includes(url.port)) {
    throw new Error("Only standard web ports are allowed.");
  }

  const hostname = url.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    net.isIP(hostname)
  ) {
    throw new Error("Private or local website addresses are not allowed.");
  }

  const addresses = await dns.lookup(hostname, { all: true });

  if (!addresses.length || addresses.some(({ address }) => isPrivateIP(address))) {
    throw new Error("Private or local website addresses are not allowed.");
  }

  return url;
};

const extractWebsiteText = async (websiteUrl) => {
  if (typeof websiteUrl !== "string" || !websiteUrl.trim()) {
    throw new Error("Website URL is required.");
  }

  const url = await validatePublicUrl(websiteUrl.trim());

  const controller = new AbortController();

  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      redirect: "error",
      headers: {
        "User-Agent": "VIRELEO-Assist-KnowledgeBot/1.0",
        Accept: "text/html",
      },
    });

    if (!response.ok) {
      throw new Error(`Website returned HTTP ${response.status}.`);
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.toLowerCase().includes("text/html")) {
      throw new Error("The URL must return an HTML webpage.");
    }

    const contentLength = Number(response.headers.get("content-length") || 0);

    if (contentLength > 2 * 1024 * 1024) {
      throw new Error("Website HTML exceeds the 2 MB limit.");
    }

    const html = await response.text();

    if (Buffer.byteLength(html, "utf8") > 2 * 1024 * 1024) {
      throw new Error("Website HTML exceeds the 2 MB limit.");
    }

    const $ = cheerio.load(html);

    $(
      "script, style, noscript, iframe, svg, nav, footer, header, form, " +
      "button, input, textarea, select, aside"
    ).remove();

    const title = $("title").first().text().trim();

    const mainContent =
      $("main").first().text() ||
      $("article").first().text() ||
      $("body").text();

    const text = mainContent
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_CONTENT_LENGTH);

    if (text.length < 30) {
      throw new Error("Not enough readable text found on this website.");
    }

    return {
      title: title || url.hostname,
      content: text,
      url: url.toString(),
    };
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Website request timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = { extractWebsiteText };
