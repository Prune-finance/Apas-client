import { useState, useEffect } from "react";
import { fetchBalances } from "@/lib/api/balance";


export function useUserBalances(id: string = "") {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  async function fetchBalance() {
    setLoading(true);
    try {
      const { data } = await fetchBalances();

      setBalance(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchBalance();

  useEffect(() => {
    fetchBalance();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, balance, revalidate };
}
