/**
 * Shortlist (J15-07) sample data. The CFO shortlist is Figma's; the Head of Procurement and Chief People
 * Officer shortlists follow what the Your briefs cards say (4 candidates, 2 waiting, 2 interviews booked;
 * 5 candidates, Toyin Alade hired). Candidates other than Olumide Bakare are filled in the same way.
 * state: new | requested | agreed | declined | withdrew | hired | closed
 * Weekdays for 2026: 8 Dec Tue, 10 Dec Thu, 14 Dec Mon.
 */
import { loadAccount, saveAccount } from "./account.js";
import { TODAY } from "./data.js";

const c = (o) => o;

export const SHORTLISTS = {
  "BLK-2611-007": {
    title: "Chief Financial Officer", lead: "DE", defaultId: "olumide", viewDate: "9 Dec 2026", delivered: "Tuesday 8 December",
    candidates: [
      c({ id: "ngozi", name: "Ngozi Eze", init: "NE", yrs: 12, role: "CFO, Red Star Express", head: "CFO at Red Star Express", loc: "Lagos", state: "new",
        checks: "ICAN verified", refs: "2 of 2 references", expect: "₦130m plus bonus", notice: "3 months",
        career: [["CFO", "Red Star Express", "2019 to now"], ["Finance Director", "GIG Logistics", "2015 to 2019"], ["Financial Controller", "DHL Nigeria", "2012 to 2015"]],
        standout: "Cut working-capital days by a third across 14 depots (confirmed by both referees)" }),
      c({ id: "olumide", name: "Olumide Bakare", init: "OB", yrs: 18, role: "Group Finance Director, Nestlé Nigeria", head: "Group Finance Director at Nestlé Nigeria", loc: "Lagos", state: "requested", him: { obj: "him", subj: "He", isnt: "he" },
        checks: "FCA and ICAN verified", refs: "2 of 2 references", expect: "₦150m plus bonus", notice: "3 months",
        career: [["Group Finance Director", "Nestlé Nigeria", "2019 to now"], ["Finance Director, West Africa", "Guinness Nigeria", "2014 to 2019"], ["Head of Treasury", "First Bank", "2010 to 2014"]],
        standout: "Led a ₦40bn debt refinancing (confirmed by both referees)",
        agreed: { when: "Monday 14 December, 10am", email: "olumide.bakare@gmail.com", phone: "0803 112 4407" },
        withdrew: { on: "Thursday 10 December", why: "accepted a counter-offer" } }),
      c({ id: "ahmed", name: "Ahmed Musa", init: "AM", yrs: 17, role: "Finance Director, Seplat Energy", head: "Finance Director at Seplat Energy", loc: "Lagos", state: "new",
        checks: "ICAN and ACCA verified", refs: "2 of 2 references", expect: "₦145m plus bonus", notice: "3 months",
        career: [["Finance Director", "Seplat Energy", "2018 to now"], ["Head of Planning", "Oando", "2012 to 2018"], ["Senior Manager", "PwC Nigeria", "2009 to 2012"]],
        standout: "Led the 2022 bond issue (confirmed by both referees)" }),
      c({ id: "toyin", name: "Toyin Alade", init: "TA", yrs: 8, role: "Deputy CFO, Access Bank", head: "Deputy CFO at Access Bank", loc: "Lagos", state: "declined", declinedWhy: "Not enough experience in our sector",
        checks: "ICAN verified", refs: "2 of 2 references", expect: "₦110m plus bonus", notice: "2 months",
        career: [["Deputy CFO", "Access Bank", "2021 to now"], ["Treasury Manager", "Access Bank", "2017 to 2021"], ["Analyst", "Stanbic IBTC", "2015 to 2017"]],
        standout: "Built the bank’s FX reporting desk (confirmed by both referees)" }),
    ],
  },
  "BLK-2610-019": {
    title: "Head of Procurement", lead: "DE", defaultId: "tunde", viewDate: "2 Dec 2026", delivered: "Thursday 22 October",
    candidates: [
      c({ id: "chidi", name: "Chidi Okonkwo", init: "CO", yrs: 15, role: "Head of Procurement, Dangote Group", head: "Head of Procurement at Dangote Group", loc: "Lagos", state: "agreed",
        checks: "CIPS verified", refs: "2 of 2 references", expect: "₦55m plus bonus", notice: "3 months",
        career: [["Head of Procurement", "Dangote Group", "2018 to now"], ["Category Lead", "Unilever Nigeria", "2013 to 2018"], ["Buyer", "Cadbury Nigeria", "2011 to 2013"]],
        standout: "Saved ₦2.1bn in a three-year packaging contract reset (confirmed by both referees)",
        agreed: { when: "Tuesday 8 December, 10am", email: "chidi.okonkwo@gmail.com", phone: "0805 220 1183" } }),
      c({ id: "funke", name: "Funke Adebayo", init: "FA", yrs: 13, role: "Procurement Director, Unilever Nigeria", head: "Procurement Director at Unilever Nigeria", loc: "Lagos", state: "agreed",
        checks: "CIPS verified", refs: "2 of 2 references", expect: "₦52m plus bonus", notice: "3 months",
        career: [["Procurement Director", "Unilever Nigeria", "2019 to now"], ["Sourcing Manager", "Nestlé Nigeria", "2014 to 2019"], ["Buyer", "Nigerian Breweries", "2012 to 2014"]],
        standout: "Moved 60% of spend to local suppliers (confirmed by both referees)",
        agreed: { when: "Thursday 10 December, 2pm", email: "funke.adebayo@gmail.com", phone: "0802 664 9051" } }),
      c({ id: "tunde", name: "Tunde Bello", init: "TB", yrs: 11, role: "Group Procurement Lead, MTN Nigeria", head: "Group Procurement Lead at MTN Nigeria", loc: "Lagos", state: "new",
        checks: "CIPS verified", refs: "2 of 2 references", expect: "₦48m plus bonus", notice: "2 months",
        career: [["Group Procurement Lead", "MTN Nigeria", "2020 to now"], ["Senior Buyer", "Airtel Nigeria", "2016 to 2020"], ["Buyer", "Etisalat Nigeria", "2014 to 2016"]],
        standout: "Ran the national tower-services tender (confirmed by both referees)" }),
      c({ id: "ifeoma", name: "Ifeoma Nwosu", init: "IN", yrs: 14, role: "Head of Sourcing, Guinness Nigeria", head: "Head of Sourcing at Guinness Nigeria", loc: "Lagos", state: "new",
        checks: "CIPS verified", refs: "2 of 2 references", expect: "₦50m plus bonus", notice: "3 months",
        career: [["Head of Sourcing", "Guinness Nigeria", "2018 to now"], ["Category Manager", "Diageo", "2013 to 2018"], ["Buyer", "Coca-Cola Nigeria", "2011 to 2013"]],
        standout: "Built the first supplier-risk scorecard in the group (confirmed by both referees)" }),
    ],
  },
  "BLK-2608-004": {
    title: "Chief People Officer", lead: "DE", defaultId: "toyin2", viewDate: "2 Dec 2026", delivered: "Thursday 17 September", closed: true,
    candidates: [
      c({ id: "toyin2", name: "Toyin Alade", init: "TA", yrs: 15, role: "HR Director, Zenith Bank", head: "HR Director at Zenith Bank", loc: "Lagos", state: "hired",
        checks: "CIPM verified", refs: "2 of 2 references", expect: "₦70m plus bonus", notice: "3 months",
        career: [["HR Director", "Zenith Bank", "2018 to 2026"], ["Head of Talent", "Stanbic IBTC", "2013 to 2018"], ["HR Manager", "Shell Nigeria", "2010 to 2013"]],
        standout: "Rebuilt graduate hiring and cut time to offer by half (confirmed by both referees)" }),
      c({ id: "kelechi", name: "Kelechi Madu", init: "KM", yrs: 16, role: "Group HR Director, Transcorp", head: "Group HR Director at Transcorp", loc: "Lagos", state: "closed",
        checks: "CIPM verified", refs: "2 of 2 references", expect: "₦75m plus bonus", notice: "3 months",
        career: [["Group HR Director", "Transcorp", "2017 to now"], ["HR Director", "Honeywell Group", "2012 to 2017"], ["HR Manager", "Chevron Nigeria", "2009 to 2012"]],
        standout: "Led the merger of two HR functions without attrition (confirmed by both referees)" }),
      c({ id: "halima", name: "Halima Yusuf", init: "HY", yrs: 12, role: "Chief People Officer, Sterling Bank", head: "Chief People Officer at Sterling Bank", loc: "Lagos", state: "closed",
        checks: "CIPM verified", refs: "2 of 2 references", expect: "₦68m plus bonus", notice: "2 months",
        career: [["Chief People Officer", "Sterling Bank", "2020 to now"], ["HR Director", "Wema Bank", "2015 to 2020"], ["HR Manager", "FCMB", "2012 to 2015"]],
        standout: "Introduced the bank’s first structured career paths (confirmed by both referees)" }),
      c({ id: "obinna", name: "Obinna Eke", init: "OE", yrs: 14, role: "HR Director, Julius Berger", head: "HR Director at Julius Berger", loc: "Abuja", state: "closed",
        checks: "CIPM verified", refs: "2 of 2 references", expect: "₦65m plus bonus", notice: "3 months",
        career: [["HR Director", "Julius Berger", "2019 to now"], ["Head of Reward", "Dangote Group", "2014 to 2019"], ["HR Manager", "Total Nigeria", "2011 to 2014"]],
        standout: "Ran a 4,000-person site workforce plan (confirmed by both referees)" }),
      c({ id: "rasheed", name: "Rasheed Lawal", init: "RL", yrs: 11, role: "HR Director, Flour Mills", head: "HR Director at Flour Mills", loc: "Lagos", state: "closed",
        checks: "CIPM verified", refs: "2 of 2 references", expect: "₦62m plus bonus", notice: "2 months",
        career: [["HR Director", "Flour Mills", "2020 to now"], ["Senior HR Manager", "Olam Nigeria", "2015 to 2020"], ["HR Manager", "PZ Cussons", "2012 to 2015"]],
        standout: "Cut voluntary attrition from 21% to 12% (confirmed by both referees)" }),
    ],
  },
};

/** the stored state of a candidate, with any ?state= preview laid over Olumide */
export function stateOf(briefId, cand, acc = loadAccount(), preview = "") {
  if (preview && cand.id === "olumide" && ["new", "requested", "agreed", "declined", "withdrew"].includes(preview)) return { state: preview };
  const s = acc.cand?.[briefId]?.[cand.id];
  return s || { state: cand.state };
}

export function setCand(briefId, candId, patch) {
  const acc = loadAccount();
  const all = acc.cand || {};
  const mine = all[briefId] || {};
  saveAccount({ cand: { ...all, [briefId]: { ...mine, [candId]: { ...(mine[candId] || {}), ...patch } } } });
}

/** a message to the search lead from the client, saved in the Messages thread */
export function sendMessage(briefId, text) {
  const acc = loadAccount();
  const mine = acc.msgs?.[briefId] || [];
  const at = new Date(TODAY.getTime() + (mine.length + 1) * 60000).toISOString();
  saveAccount({ msgs: { ...(acc.msgs || {}), [briefId]: [...mine, { at, text }] } });
}

/** shortlists that exist for the client: the ones in the data, minus a search with no shortlist yet */
export function myShortlists(acc = loadAccount(), withCfo = false) {
  if (acc.none) return [];
  const ids = ["BLK-2610-019", "BLK-2608-004"];
  if (withCfo || acc.hire?.["BLK-2611-007"]) ids.unshift("BLK-2611-007");
  return ids;
}
