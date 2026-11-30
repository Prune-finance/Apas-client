import { Box, Loader } from "@mantine/core";

// Shown the moment a link is clicked, while the next page loads, so a click
// gets instant feedback instead of looking like it did nothing
export default function Loading() {
  return (
    <Box ta="center" py={120}>
      <Loader size="sm" color="var(--prune-primary-700)" />
    </Box>
  );
}
