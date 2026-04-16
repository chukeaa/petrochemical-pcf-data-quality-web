import rawDataset from "../data/unified-pcf-demo-invalid.json";

export type DemoProduct = {
  row_no: number;
  product_id: string;
  product_name: string;
  product_category: string;
  cas_number: string;
  declared_unit: string;
  system_boundary: string;
  output_mass_t: number;
  lower_heating_value_gj_per_t: number;
  market_price_cny_per_t: number;
  feedstock_emission_tco2e: number;
  utility_emission_tco2e: number;
  direct_emission_tco2e: number;
  logistics_emission_tco2e: number;
  shared_unit_allocated_tco2e: number;
  total_product_emission_tco2e: number;
  pcf_tco2e_per_t: number;
};

export type DemoDataset = {
  dataset_id: string;
  reporting_period: string;
  company_name: string;
  site_name: string;
  methodology: {
    standard: string;
    system_boundary: string;
    declared_unit: string;
    default_allocation_method: string;
  };
  shared_unit: {
    unit_id: string;
    unit_name: string;
    total_shared_emission_tco2e: number;
    products_count: number;
  };
  products: DemoProduct[];
};

export const demoDataset = rawDataset as DemoDataset;
