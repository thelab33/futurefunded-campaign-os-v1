"use client";
import {useState} from "react";
import styles from "./finances.module.css";
type Row={reference:string;state:string;grossCents:number;refundedCents:number;remainingPrincipalCents:number};
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
export function TransactionRegister({rows}:{rows:Row[]}){
 const [query,setQuery]=useState(""); const [state,setState]=useState("");
 const filtered=rows.filter(r=>r.reference.toLowerCase().includes(query.trim().toLowerCase())&&(!state||r.state===state));
 return <><div className={styles.filters}><label>Search reference<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Transaction reference"/></label><label>Status<select value={state} onChange={e=>setState(e.target.value)}><option value="">All statuses</option>{Array.from(new Set(rows.map(r=>r.state))).sort().map(s=><option key={s}>{s}</option>)}</select></label></div><p role="status">Showing {filtered.length} of {rows.length} loaded records · CSV exports the full authorized ledger.</p><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Transaction ledger"><table><thead><tr>{["Reference","Status","Gross","Refunded","Retained"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.reference}><td><details><summary>{r.reference}</summary><p>Gross: {money(r.grossCents)}<br/>Refunded: {money(r.refundedCents)}<br/>Retained: {money(r.remainingPrincipalCents)}</p></details></td><td><span className={styles.transactionState}>{r.state}</span></td><td>{money(r.grossCents)}</td><td>{money(r.refundedCents)}</td><td>{money(r.remainingPrincipalCents)}</td></tr>)}</tbody></table>{!filtered.length&&<p>No matching transactions.</p>}</div></>;
}
