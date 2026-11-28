const hex = (n: number): string => '0x' + n.toString(16).toUpperCase().padStart(4, '0');

export function describeDevice(d: HIDDevice): string {
  const interfaces = d.collections.map(
    (c) =>
      `  usagePage ${hex(c.usagePage ?? 0)} usage ${hex(c.usage ?? 0)}` +
      `  in:${c.inputReports?.length ?? 0} out:${c.outputReports?.length ?? 0} feature:${c.featureReports?.length ?? 0}`,
  );
  return [d.productName, `VID ${hex(d.vendorId)}  PID ${hex(d.productId)}`, ...interfaces].join('\n');
}

export async function probe(): Promise<string> {
  if (!('hid' in navigator)) {
    return "This preview can't reach USB devices. The probe needs Chrome or Edge with NUTCTRL running on its own site, or the desktop build.";
  }
  try {
    const devices = await navigator.hid.requestDevice({ filters: [] });
    if (!devices.length) return 'No device chosen.';
    return devices.map(describeDevice).join('\n\n');
  } catch (err) {
    const name = err instanceof Error ? err.name : 'error';
    return `The browser blocked USB access here (${name}). The probe needs NUTCTRL on its own site or the desktop build.`;
  }
}