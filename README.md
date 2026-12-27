# Automobile Production Analytics | Power BI

**2023–2025 · 5 plants · 20 production lines · 10 vehicle models · 3 shifts**

Did the plants produce more vehicles while keeping defects and costs under control? Across the five plants, annual output rose **5.70%** from 2023 to 2025. The defect rate fell from **3.18% to 2.40%**, while manufacturing cost per vehicle rose **5.11%**.

This portfolio project uses 53,810 **simulated** production records. Each row covers one shift on one production line on a given date. The figures illustrate manufacturing analysis and do not represent a specific automaker.

## Performance over time

| Year | Vehicles produced | Target achieved | OEE | Defect rate | Cost per vehicle |
|---|---:|---:|---:|---:|---:|
| 2023 | 1,760,283 | 98.88% | 80.82% | 3.18% | ₹586,602 |
| 2024 | 1,817,706 | 99.28% | 82.46% | 2.93% | ₹603,707 |
| 2025 | 1,860,544 | 99.83% | 84.56% | 2.40% | ₹616,548 |
| **All years** | **5,438,533** | **99.34%** | **82.63%** | **2.83%** | **₹602,564** |

OEE stands for overall equipment effectiveness. The all-years row uses the underlying records to calculate each rate. Costs are in Indian rupees, rounded to the nearest rupee.

## Explore the report

| Power BI page | Question to investigate | Where to look |
|---|---|---|
| **Production Overview** | Which plants missed their targets? | Monthly actuals vs. targets, plant rankings, model output, fuel mix and shift comparisons |
| **Machine Performance** | Where did the plants lose operating time? | Downtime by cause and machine type, plant OEE and the production-line heatmap |
| **Quality Control** | Do defect rates vary by shift for the same model? | Model-by-shift heatmap, defect categories, rework and rejection counts |
| **Cost Analysis** | How do manufacturing costs and energy use vary? | Cost per vehicle by plant and shift, non-material costs and kWh per vehicle by model |

### Findings worth investigating

- **Production shortfall.** The plants produced 36,247 fewer vehicles than planned. Sanand missed its target by 29,615 units and Gurugram by 16,859. The other three plants together exceeded their targets by 10,227 units.
- **Equipment breakdowns.** Breakdowns accounted for 7,212.62 of 20,596.33 downtime hours (35.02%), the largest recorded cause. Filtering by line helps identify where to start a maintenance review.
- **Shift quality.** All 10 models had higher defect rates on the night shift than on the morning shift. The combined rates were 3.16% and 2.52%, respectively. The pattern warrants further investigation into line conditions and changeovers.
- **Cost comparisons.** Materials accounted for 96.17% of production cost. The cost breakdown chart separates the remaining expenses so labour, energy, overhead and rework are easier to compare. Use the vehicle model filter when comparing plants because their product mixes differ.

## How the report works

I used **Power Query** to import the CSV, promote headers and set data types. The report uses **23 DAX measures**, 24 KPI cards and 20 charts and matrices. Page navigation, dropdown slicers, tooltips and conditional formatting support comparisons across the four pages.

The OEE calculation weights first-pass good units by each record's ideal cycle time. It converts planned production minutes to seconds so the numerator and denominator use the same unit.

```dax
OEE % =
DIVIDE(
    SUMX(
        'Automobile_Production_2023_2025',
        'Automobile_Production_2023_2025'[First_Pass_Good_Units] *
        'Automobile_Production_2023_2025'[Ideal_Cycle_Seconds]
    ),
    SUM('Automobile_Production_2023_2025'[Planned_Production_Minutes]) * 60
)
```

On the quality page, a separate category table and a DAX measure using `SELECTEDVALUE` and `SWITCH` group defects into fitment, paint, electrical and other issues.

Of 153,984 defective units, 140,454 were reworked and 13,530 were rejected. The **defect rate (2.83%)** counts all defective units, while the **rejection rate (0.25%)** counts only rejected units. Both use total production as the denominator.

## Run a sample analysis

1. Download the project's `.pbix` file and open it in Power BI Desktop. The saved report includes the imported data.
2. Open **Production Overview** and select **2025**, **Pune** and **Morning**.
3. Check the KPI cards for **137,370 vehicles** against a target of **134,278**, or **102.30%** of target.
4. Ctrl-click **Reset Filters** in Desktop edit mode. Open **Quality Control** and compare the Morning and Night columns in the model heatmap.

To refresh the data, point the Power Query source to a local copy of `Automobile_Production_2023_2025.csv` with the same column names and data types.

---

Built by [Vishal Joshi](https://github.com/vjvishal98)
