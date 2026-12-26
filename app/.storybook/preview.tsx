import type { Preview } from "@storybook/react-vite";
import "goose-ds/styles.css";
import "../src/styles/goose-theme.css";
import "../src/styles/global.css";

const preview: Preview = {
  initialGlobals: { viewport: { value: "phone", isRotated: false } },
  parameters: {
    layout: "padded",
    controls: { expanded: true },
    backgrounds: { disable: true },
    options: {
      storySort: {
        method: "alphabetical",
        order: ["Mocks", "Approved", "Screens", "App", "Areas", "Components"],
      },
    },
    viewport: {
      options: {
        phone: { name: "Phone (390)", styles: { width: "390px", height: "844px" }, type: "mobile" },
        tablet: {
          name: "Tablet (820)",
          styles: { width: "820px", height: "1180px" },
          type: "tablet",
        },
        desktop: {
          name: "Desktop (1440)",
          styles: { width: "1440px", height: "900px" },
          type: "desktop",
        },
      },
    },
  },
};

export default preview;
