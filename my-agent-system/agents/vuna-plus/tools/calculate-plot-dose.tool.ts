import { defineSharedTool } from "glove-foundry";
import { z } from "zod";

const calculatePlotDose = defineSharedTool({
  description: "Calculate product quantity from a verified label rate and plot area",
  tool: {
    name: "calculate_plot_dose",
    description:
      "Multiply plot area in hectares by a product-label rate per hectare. Only use a rate verified from the exact product label; this tool does not recommend or validate a pesticide rate.",
    inputSchema: z.object({
      productName: z.string().min(1),
      plotAreaHectares: z.number().positive(),
      labelRatePerHectare: z.number().positive(),
      unit: z.string().min(1).describe("The label's rate unit, for example litres or kilograms"),
      labelReference: z.string().min(1).describe("Where the rate was verified, such as the label section"),
    }),
    async do(input) {
      const quantity = Math.round(input.plotAreaHectares * input.labelRatePerHectare * 1000) / 1000;
      return {
        status: "success" as const,
        data: {
          productName: input.productName,
          plotAreaHectares: input.plotAreaHectares,
          labelRatePerHectare: input.labelRatePerHectare,
          quantity,
          unit: input.unit,
          labelReference: input.labelReference,
          note: "Follow the full product label, including PPE, application limits, pre-harvest interval, and local restrictions.",
        },
      };
    },
  },
});

export default calculatePlotDose;