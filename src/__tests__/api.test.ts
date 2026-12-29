import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "../api";

describe("api client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("encodes filters and forwards AbortSignal on history requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ crmId: "CRM-10482", interactions: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const controller = new AbortController();
    await api.getCustomerHistory("CRM 10482", 14, "voice", "q-2002", controller.signal);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/customers/CRM%2010482/history?days=14&mediaType=voice&queueId=q-2002");
    expect(init.signal).toBe(controller.signal);
  });

  it("deduplicates concurrent identical GET requests to prevent StrictMode abort churn", async () => {
    let resolveFetch!: (res: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = api.getOrganization();
    const second = api.getOrganization();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(JSON.stringify({ id: "org-1", name: "Acme EU" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const [a, b] = await Promise.all([first, second]);
    expect(a).toEqual({ id: "org-1", name: "Acme EU" });
    expect(b).toEqual(a);
  });

  it("fetches Agent Copilot conversation summaries", async () => {
    const payload = {
      sessionSummaries: [
        {
          id: "sum-5001",
          status: "Completed",
          confidence: 0.94,
          text: "Customer requested SEPA limit increase.",
        },
      ],
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await api.getConversationSummaries("conv-5001");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/genesys/conversations/conv-5001/summaries");
    expect(res).toEqual(payload);
  });

  it("sends JSON POST payload when adding a CRM note", async () => {
    const created = { id: "crm-n-11", crmId: "CRM-10482", text: "Callback booked", author: "Sofia" };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await api.addCustomerNote("CRM-10482", "Callback booked", "Sofia");
    expect(result).toEqual(created);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/customers/CRM-10482/notes");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ text: "Callback booked", author: "Sofia" });
  });

  it("parses RFC 9457 ProblemDetail into ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ title: "Customer Not Found", detail: "Unknown CRM ID CRM-999" }),
          { status: 404, headers: { "Content-Type": "application/problem+json" } }
        )
      )
    );

    await expect(api.getCustomerProfile("CRM-999")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      title: "Customer Not Found",
      message: "Unknown CRM ID CRM-999",
    } as Partial<ApiError>);
  });
});
