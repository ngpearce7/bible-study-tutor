import { webMedia } from "@/data/webMedia";
import { ConvexAuthProvider, type TokenStorage } from "@convex-dev/auth/react";
import * as SecureStore from "expo-secure-store";
import { ConvexReactClient } from "convex/react";
import { Stack } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";

// Let the themed document canvas show behind the keyboard-sized web screen.
const navigationTheme = Platform.OS === "web"
  ? { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: "transparent" } }
  : DefaultTheme;

const SITE_TITLE = "Bible Study Tutor | Free Bible Study App and Printable Worksheets";
const SITE_DESCRIPTION =
  "Study the Bible for free on desktop or mobile. Read Scripture, follow a guided study, keep a journal and print worksheets for yourself or a group.";
const siteUrl = (process.env.EXPO_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const siteImage = siteUrl ? `${siteUrl}/social-preview.png` : undefined;
const siteRoot = (siteUrl || "https://biblestudytutor.org") + "/";
const publisher = { "@id": siteRoot + "#organization" };
const website = { "@id": siteRoot + "#website" };
const application = { "@id": siteRoot + "#application" };
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      ...publisher, "@type": "Organization", name: "Bible Study Tutor",
      url: siteRoot, logo: siteRoot + "apple-touch-icon.png"
    },
    {
      ...website, "@type": "WebSite", name: "Bible Study Tutor",
      url: siteRoot, description: SITE_DESCRIPTION, publisher
    },
    {
      "@type": "WebPage", "@id": siteRoot + "#webpage",
      name: SITE_TITLE, description: SITE_DESCRIPTION, url: siteRoot,
      isPartOf: website, publisher, mainEntity: application
    },
    {
      ...application, "@type": "SoftwareApplication", name: "Bible Study Tutor",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, iOS, Android",
      description: SITE_DESCRIPTION, url: siteRoot, image: siteImage, publisher,
      featureList: [
        "Bible reader",
        "Bible reading plans",
        "Guided Bible study methods",
        "Printable Bible study worksheets",
        "Scripture memorization",
        "Bible study journal",
        "Private encouragement circles"
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "AUD"
      }
    }
  ]
};

function resolveConvexUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_CONVEX_URL;

  if (!configuredUrl) {
    throw new Error("Missing EXPO_PUBLIC_CONVEX_URL. Set it in the hosting environment before building the app.");
  }

  if (Platform.OS !== "web" || typeof window === "undefined") return configuredUrl;

  try {
    const url = new URL(configuredUrl);
    const appHost = window.location.hostname;
    const isLocalConvexHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const isLocalAppHost = appHost === "localhost" || appHost === "127.0.0.1";

    if (isLocalConvexHost && isLocalAppHost) {
      url.hostname = appHost;
      return url.toString().replace(/\/$/, "");
    }
  } catch {
    return configuredUrl;
  }

  return configuredUrl;
}

const convexUrl = resolveConvexUrl();
const convex = new ConvexReactClient(convexUrl, {
  unsavedChangesWarning: false
});

const authStorage: TokenStorage = {
  getItem: (key) => (Platform.OS === "web" && typeof localStorage !== "undefined" ? localStorage.getItem(key) : SecureStore.getItemAsync(key)),
  setItem: (key, value) => {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
      return;
    }

    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key) => {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.removeItem(key);
      return;
    }

    return SecureStore.deleteItemAsync(key);
  }
};

export default function RootLayout() {
  return (
    <ConvexAuthProvider client={convex} storage={authStorage} storageNamespace="bible-study-tutor-auth">
      <Head>
        <title>{SITE_TITLE}</title>
        <meta name="description" content={SITE_DESCRIPTION} />
        <meta name="keywords" content="free Bible study app, printable Bible study worksheets, Bible study methods, Scripture journal, memory verses, Bible study tutor, church Bible study" />
        <meta name="robots" content="index, follow" />
        <meta name="application-name" content="Bible Study Tutor" />
        <meta name="apple-mobile-web-app-title" content="Bible Study Tutor" />
        <meta name="theme-color" content="#edf1f4" />
        <meta property="og:site_name" content="Bible Study Tutor" />
        <meta property="og:locale" content="en_AU" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={SITE_TITLE} />
        <meta property="og:description" content={SITE_DESCRIPTION} />
        {siteUrl ? <meta property="og:url" content={siteUrl} /> : null}
        {siteImage ? <meta property="og:image" content={siteImage} /> : null}
        {siteImage ? <meta property="og:image:alt" content="Bible Study Tutor app icon" /> : null}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={SITE_TITLE} />
        <meta name="twitter:description" content={SITE_DESCRIPTION} />
        {siteImage ? <meta name="twitter:image" content={siteImage} /> : null}
        {siteUrl ? <link rel="canonical" href={siteUrl} /> : null}
        <link rel="icon" href="/favicon-bookmark-cross.ico" sizes="any" />
        <link rel="icon" type="image/png" href="/favicon-bookmark-cross.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        {Platform.OS === "web" ? (
          <style>{`
            @font-face {
              font-family: ionicons;
              src: url("${webMedia.icons || "/ionicons.ttf"}");
              font-display: swap;
            }

            @font-face {
              font-family: ionicons-full;
              src: url("/ionicons.ttf") format("truetype");
              font-display: swap;
            }

            ${webMedia.hero ? `
              #home-hero { background-image: url("${webMedia.hero}"); background-position: center; background-size: cover; }
              @media (max-width: 759px) {
                #home-hero { background-image: url("${webMedia.phoneHero}"); }
              }
            ` : ""}

            /* Match the initial HTML to the layout breakpoints in HomeScreen. */
            @media (max-width: 759px) {
              #startup-sidebar { display: none; }
              #startup-content > div { padding: 14px; }
              #startup-hero-title { font-size: 30px; line-height: 36px; }
              #startup-actions > * { flex: 1; min-width: 0; }
            }
            @media (min-width: 760px) {
              #startup-mobile { display: none; }
            }
            @media (min-width: 900px) {
              #startup-screen { flex-direction: row; }
              #startup-sidebar { width: 200px; padding: 16px; gap: 22px; }
            }
            @media (min-width: 1200px) {
              #startup-home { flex-direction: row; }
              #startup-home > :last-child { width: 360px; }
            }

            @font-face {
              font-family: MaterialCommunityIcons;
              src: url("/material-community-icons.ttf") format("truetype");
              font-display: swap;
            }
          `}</style>
        ) : null}
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Head>
      <StatusBar style="dark" />
      <ThemeProvider value={navigationTheme}>
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </ConvexAuthProvider>
  );
}
