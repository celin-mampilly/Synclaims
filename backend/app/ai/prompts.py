EXTRACT_PROMPT = """
You are a legal document analyst for Indian motor accident insurance claims.
Extract the following from the provided documents:
- Accident date and time
- Accident location
- Vehicle numbers involved
- Claimed compensation amount
- Injury description
- Hospital name and admission date
- FIR number and date

Documents:
{documents}

Respond in JSON format only.
"""

CROSS_CHECK_PROMPT = """
You are a fraud detection specialist for Indian motor insurance claims.
Given these extracted facts:
{extracted_facts}

Identify any contradictions such as:
- FIR date/time vs hospital admission time
- Claimed injury severity vs medical records
- Claimed amount vs actual bills
- Vehicle insurance validity on accident date

List each contradiction clearly. Respond in JSON: {{"contradictions": [...]}}
"""

RISK_SCORE_PROMPT = """
Based on these contradictions in a motor accident insurance claim:
{contradictions}

Assign a fraud risk level: low, medium, or high.
Provide a plain-language explanation for each red flag.
Respond in JSON: {{"risk_level": "low|medium|high", "explanation": "..."}}
"""

ACTION_PROMPT = """
Given fraud risk level: {risk_level}
Contradictions: {contradictions}

Recommend one of:
- fast_track_settlement (low risk)
- flag_for_investigator (medium risk, list specific points)
- hold_and_query (high risk, draft a query letter to claimant)

Respond in JSON: {{"action": "...", "details": "..."}}
"""