// A name as it's said: "MinutesInput" is "Minutes Input"
export const spoken = (name) => String(name).replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, '$1 $2');
