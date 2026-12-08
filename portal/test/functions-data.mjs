/* A larger matrix for the Compliance Functions parity checks: enough
   functions to page (15 to a page), risk areas with and without domains,
   every rating, assessed ratings over hand-set ones, open and closed gaps,
   open and cleared flags, one, two or no Compliance Owners (and the fixed
   owner lookup when the junction has none), an owner who has left, link
   labels that only the search text holds, and names whose order depends on
   the comparison (capitals, accents). Added to the mock's Dataverse rows
   after startPortal(), so the Web API and Liquid's fetchxml read the same
   rows. Junction rows are written Primary first, then by name, the order the
   Liquid page picks the first Compliance Owner in. */

const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

export function addFunctions(dv) {
  dv.su_riskareas.push(
    { su_riskareaid: G(4), su_name: "Research Integrity" },
    { su_riskareaid: G(5), su_name: "academic Affairs" }
  );
  dv.su_domains.push(
    { su_domainid: G(13), su_name: "Human Subjects", _su_riskarea_value: G(4) },
    { su_domainid: G(14), su_name: "export controls", _su_riskarea_value: G(4) },
    { su_domainid: G(15), su_name: "Animal Care", _su_riskarea_value: G(4) },
    { su_domainid: G(16), su_name: "Workplace Safety", _su_riskarea_value: G(1) }
  );
  dv.su_compliancedirectorys.push(
    { su_compliancedirectoryid: G(110), su_name: "Zoe Abernathy", su_email: "zabernathy@syr.edu", su_unit: "Office of Research", su_active: true },
    { su_compliancedirectoryid: G(111), su_name: "Ben Okafor", su_email: "bokafor@syr.edu", su_unit: "Human Resources", su_active: true },
    { su_compliancedirectoryid: G(112), su_name: "Émile Durand", su_email: "edurand@syr.edu", su_unit: "Environmental Health", su_active: true },
    { su_compliancedirectoryid: G(113), su_name: "aaron lowercase", su_email: "alower@syr.edu", su_active: true }
  );
  const NAMES = ["Annual Fire Safety Report", "animal Welfare Assurance", "Émigré Visa Tracking", "Export License Review", "IRB Continuing Review",
    "Laboratory Chemical Hygiene", "Title IX Training", "title ix Grievance Process", "Conflict of Interest Disclosure", "Data Breach Notification",
    "Records Retention", "Minors on Campus", "Drug-Free Workplace", "Gainful Employment Disclosure", "Equity in Athletics Report",
    "Effort Reporting", "Hazardous Waste Manifest", "Payroll Tax Filing", "Student Privacy (FERPA)", "Accessibility Review",
    "Clery Timely Warning", "Visa Sponsorship", "Biosafety Committee", "Radiation Safety", "Lead Testing in Water",
    "Overtime Classification", "Research Misconduct Inquiry", "Space Utilization Survey", "Endowment Reporting", "Copyright Agent Filing",
    "zebra Crossing Inspection", "Aardvark Policy"];
  const AREA = [[G(1), G(10)], [G(1), G(16)], [G(2), G(11)], [G(3), G(12)], [G(3), null], [G(4), G(13)], [G(4), G(14)], [G(4), G(15)], [G(5), null]];
  const RISK = [100000001, 100000002, 100000003, null];
  const STATUTES = [["Higher Education Opportunity Act", "20 U.S.C. § 1094", "https://www.law.cornell.edu/uscode/text/20/1094"],
    ["Title IX", "20 U.S.C. § 1681", ""], ["Export Administration Regulations", "15 C.F.R. 730", "https://www.ecfr.gov/current/title-15"],
    [null, null, null], ["HIPAA", "45 C.F.R. 164", ""]];
  const PEOPLE = [G(100), G(101), G(102), G(103), G(104), G(110), G(111), G(112), G(113)];
  let own = 0, gap = 0, flag = 0, link = 0;
  NAMES.forEach((name, i) => {
    const id = G(2000 + i);
    const [ra, dm] = AREA[i % AREA.length];
    const [statute, citation, url] = STATUTES[i % STATUTES.length];
    const f = { su_compliancefunctionid: id, su_name: name, su_functioncode: i % 7 === 3 ? null : "F-" + (100 + i),
      _su_riskarea_value: ra, _su_domain_value: dm, su_statute: statute, su_citation: citation, su_statuteurl: url,
      su_risk: RISK[i % 4], su_assessedrisk: i % 9 === 2 ? 100000001 : null,
      /* the governing body: Federal, State, Other, or none recorded (a new feature on the preview) */
      su_governingbody: [100000150, 100000151, null, 100000152, null][i % 5],
      _su_executiveowner_value: i % 5 === 0 ? G(101) : G(100), _su_unitowner_value: null, _su_complianceowner_value: null };
    dv.su_compliancefunctions.push(f);
    /* Compliance Owners: none, one, two (Primary first, then the other), or the fixed lookup only */
    const kind = i % 6;
    const row = (person, sub) => dv.su_functionownerships.push({ su_functionownershipid: G(3000 + own++), _su_function_value: id, _su_person_value: person, su_role: 100000032, su_subrole: sub });
    if (kind === 1) row(PEOPLE[i % PEOPLE.length], 100000040);
    if (kind === 2) {
      const a = PEOPLE[i % PEOPLE.length], b = PEOPLE[(i + 3) % PEOPLE.length];
      row(a, 100000040); row(b, 100000042);
    }
    if (kind === 3) f._su_complianceowner_value = PEOPLE[(i + 1) % PEOPLE.length];
    if (kind === 4) f._su_complianceowner_value = G(105); // left the University: Not assigned
    if (kind === 5) { row(G(111), null); row(G(112), 100000041); row(G(110), 100000042); }
    /* a Unit Owner row for Camila Ruiz on some, for "Assigned to" */
    if (i % 4 === 1) dv.su_functionownerships.push({ su_functionownershipid: G(3000 + own++), _su_function_value: id, _su_person_value: G(101), su_role: 100000031, su_subrole: 100000040 });
    /* gaps: open, in progress, no status (open), closed */
    if (i % 3 === 0) dv.su_compliancegaps.push({ su_compliancegapid: G(4000 + gap++), su_name: "Gap " + i, _su_function_value: id, su_status: 100000020 });
    if (i % 8 === 0) dv.su_compliancegaps.push({ su_compliancegapid: G(4000 + gap++), su_name: "Gap b" + i, _su_function_value: id, su_status: 100000022 });
    if (i % 10 === 5) dv.su_compliancegaps.push({ su_compliancegapid: G(4000 + gap++), su_name: "Gap c" + i, _su_function_value: id, su_status: null });
    if (i % 7 === 1) dv.su_compliancegaps.push({ su_compliancegapid: G(4000 + gap++), su_name: "Closed " + i, _su_function_value: id, su_status: 100000021 });
    /* flags: open, cleared */
    if (i % 5 === 2) dv.su_functionflags.push({ su_functionflagid: G(5000 + flag++), _su_function_value: id, su_reason: "Check", su_status: 100000050, su_flaggedon: "2026-09-01" });
    if (i % 5 === 3) dv.su_functionflags.push({ su_functionflagid: G(5000 + flag++), _su_function_value: id, su_reason: "Old", su_status: 100000051, su_flaggedon: "2026-08-01" });
    /* a link whose label only the search text holds */
    if (i % 11 === 4) dv.su_functionlinks.push({ su_functionlinkid: G(6000 + link++), su_name: "Zanzibar handbook " + i, _su_function_value: id, su_url: "https://example.edu/h" + i, su_linktype: 100000142, su_sortorder: 1, su_source: "" });
  });
}
