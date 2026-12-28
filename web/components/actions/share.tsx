"use client";

import { useEffect, useRef, useState } from "react";
import { Field } from "@/components/forms/field";
import { Leaf } from "@/components/frame/leaf";
import { copyText, handOver, toSend } from "@/lib/send-on";
import styles from "./page-tools.module.css";
import { Tip } from "./tip";
import { Tool } from "./tool";

/** Milliseconds for which "Link copied" can be read. */
const NEWS = 2500;

type Props = {
  /** What the page is called. */
  title: string;
  bare?: boolean;
};

/**
 * Hands the page on that is open. A phone has a sheet of its own for this, and a computer copies the address. Where neither is
 * possible, somebody finds the address in a field and takes it from there.
 *
 * Nobody knows what a page will be read on when it is made. So it holds both buttons, and the style sheet shows the one that fits:
 * nothing changes when the page wakes up.
 */
export function Share({ title, bare }: Props) {
  const [copied, setCopied] = useState(false);
  const [address, setAddress] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const field = useRef<HTMLInputElement>(null);

  // A page that was left stays in memory. Nothing of this is there any more when somebody comes back.
  useEffect(() => () => {
    clearTimeout(timer.current);
    setCopied(false);
    setAddress(undefined);
  }, []);

  useEffect(() => {
    if (!address) return;
    field.current!.focus();
    field.current!.select();
  }, [address]);

  const copy = async () => {
    const { url } = toSend(title, location);
    if (!(await copyText(url))) return setAddress(url);
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), NEWS);
  };
  const send = async () => {
    if (!(await handOver(toSend(title, location)))) await copy();
  };

  return (
    <>
      <Tip news>{copied && "Link copied"}</Tip>
      <Tool icon="share" name="Share this page" word="Share" bare={bare} className={styles.sends} onClick={send} />
      <Tool icon="link" name="Copy link" word="Copy link" bare={bare} className={styles.copies} onClick={copy} />
      <Leaf title="Copy this *link*" open={Boolean(address)} onClose={() => setAddress(undefined)}>
        <Field ref={field} label="The address of this page" value={address ?? ""} readOnly />
      </Leaf>
    </>
  );
}
